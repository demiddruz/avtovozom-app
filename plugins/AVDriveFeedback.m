#import <CoreHaptics/CoreHaptics.h>
#import <React/RCTBridgeModule.h>
#import <UIKit/UIKit.h>

// A single native pattern stays in time even when the catalogue starts rendering.
@interface AVDriveFeedback : NSObject <RCTBridgeModule>
@property (nonatomic, strong) CHHapticEngine *engine;
@property (nonatomic, strong) id<CHHapticPatternPlayer> player;
@end

@implementation AVDriveFeedback
RCT_EXPORT_MODULE();
+ (BOOL)requiresMainQueueSetup { return NO; }
- (dispatch_queue_t)methodQueue { return dispatch_get_main_queue(); }

- (void)stopDrive {
  [[NSNotificationCenter defaultCenter] removeObserver:self];
  [self.player stopAtTime:CHHapticTimeImmediate error:nil];
  self.player = nil;
  [self.engine stopWithCompletionHandler:nil];
  self.engine = nil;
}

- (void)backgrounded:(NSNotification *)note { [self stopDrive]; }
RCT_EXPORT_METHOD(stop) { [self stopDrive]; }

RCT_EXPORT_METHOD(play:(double)seconds) {
  [self stopDrive];
  if (UIAccessibilityIsReduceMotionEnabled() ||
      UIApplication.sharedApplication.applicationState != UIApplicationStateActive ||
      ![CHHapticEngine capabilitiesForHardware].supportsHaptics) return;
  const double duration = fmin(1.4, fmax(0.4, seconds));
  CHHapticEngine *engine = [[CHHapticEngine alloc] initAndReturnError:nil];
  if (!engine) return;
  engine.playsHapticsOnly = YES;
  self.engine = engine;
  [[NSNotificationCenter defaultCenter] addObserver:self selector:@selector(backgrounded:)
    name:UIApplicationWillResignActiveNotification object:nil];

  CFTimeInterval start = CACurrentMediaTime();
  __weak typeof(self) weakSelf = self;
  [engine startWithCompletionHandler:^(NSError *error) {
    dispatch_async(dispatch_get_main_queue(), ^{
      AVDriveFeedback *owner = weakSelf;
      if (!owner || owner.engine != engine) return;
      const double elapsed = CACurrentMediaTime() - start;
      if (error || elapsed > 0.12 || UIAccessibilityIsReduceMotionEnabled() ||
          UIApplication.sharedApplication.applicationState != UIApplicationStateActive) {
        [owner stopDrive];
        return;
      }
      // One smooth roll. Account for engine wake-up and coast silently into the wordmark.
      const double span = 0.84 * duration - elapsed;
      NSArray *params = @[
        [[CHHapticEventParameter alloc] initWithParameterID:CHHapticEventParameterIDHapticIntensity value:0.54f],
        [[CHHapticEventParameter alloc] initWithParameterID:CHHapticEventParameterIDHapticSharpness value:0.12f]
      ];
      CHHapticEvent *roll = [[CHHapticEvent alloc] initWithEventType:CHHapticEventTypeHapticContinuous
        parameters:params relativeTime:0 duration:span];
      // Ramp up over the first few frames, then lose intensity as the truck slows.
      const struct { double fraction; float gain; } envelope[] = {
        {0, 0}, {0.045, 1.0f}, {0.15, 0.86f}, {0.34, 0.60f},
        {0.54, 0.38f}, {0.72, 0.21f}, {0.90, 0.065f}, {1, 0}
      };
      NSMutableArray *points = [NSMutableArray array];
      for (NSUInteger i = 0; i < sizeof(envelope) / sizeof(envelope[0]); i++) {
        [points addObject:[[CHHapticParameterCurveControlPoint alloc]
          initWithRelativeTime:span * envelope[i].fraction value:envelope[i].gain]];
      }
      CHHapticParameterCurve *fade = [[CHHapticParameterCurve alloc]
        initWithParameterID:CHHapticDynamicParameterIDHapticIntensityControl controlPoints:points relativeTime:0];
      CHHapticPattern *pattern = [[CHHapticPattern alloc] initWithEvents:@[roll] parameterCurves:@[fade] error:nil];
      if (!pattern) { [owner stopDrive]; return; }
      owner.player = [engine createPlayerWithPattern:pattern error:nil];
      if (![owner.player startAtTime:CHHapticTimeImmediate error:nil]) [owner stopDrive];
    });
  }];
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(duration * NSEC_PER_SEC)),
    dispatch_get_main_queue(), ^{
      if (weakSelf.engine == engine) [weakSelf stopDrive];
    });
}
@end
