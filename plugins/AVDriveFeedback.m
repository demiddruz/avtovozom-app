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

  // A low, rounded rolling pulse. The intervals grow as the transporter brakes.
  NSMutableArray *events = [NSMutableArray array];
  NSArray *times = @[@0.02, @0.115, @0.23, @0.37, @0.55, @0.79];
  NSArray *strengths = @[@0.82, @0.64, @0.47, @0.32, @0.20, @0.10];
  for (NSUInteger i = 0; i < times.count; i++) {
    NSArray *params = @[
      [[CHHapticEventParameter alloc] initWithParameterID:CHHapticEventParameterIDHapticIntensity
        value:[strengths[i] floatValue]],
      [[CHHapticEventParameter alloc] initWithParameterID:CHHapticEventParameterIDHapticSharpness
        value:0.32f - i * 0.05f]
    ];
    [events addObject:[[CHHapticEvent alloc] initWithEventType:CHHapticEventTypeHapticTransient
      parameters:params relativeTime:[times[i] doubleValue] * duration]];
  }
  CHHapticPattern *pattern = [[CHHapticPattern alloc] initWithEvents:events parameters:@[] error:nil];
  if (!pattern) { [self stopDrive]; return; }
  CFTimeInterval start = CACurrentMediaTime();
  __weak typeof(self) weakSelf = self;
  [engine startWithCompletionHandler:^(NSError *error) {
    dispatch_async(dispatch_get_main_queue(), ^{
      AVDriveFeedback *owner = weakSelf;
      if (!owner || owner.engine != engine) return;
      if (error || CACurrentMediaTime() - start > 0.12) { [owner stopDrive]; return; }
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
