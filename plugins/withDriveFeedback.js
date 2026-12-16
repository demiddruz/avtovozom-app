const { IOSConfig, withXcodeProject } = require("@expo/config-plugins");
const fs = require("node:fs");
const path = require("node:path");

// Keep the generated iOS project reproducible across expo prebuild and the Mac workspace.
function addDriveFeedback(project, ios, group) {
  const name = "AVDriveFeedback.m";
  const source = path.join(ios, group, name);
  fs.copyFileSync(path.join(__dirname, name), source);
  IOSConfig.XcodeUtils.addBuildSourceFileToGroup({
    filepath: group + "/" + name, groupName: group, project,
  });
  if (!project.hasFile("System/Library/Frameworks/CoreHaptics.framework")) {
    project.addFramework("CoreHaptics.framework");
  }
  return project;
}
module.exports = config => withXcodeProject(config, mod => {
  const { projectName, platformProjectRoot } = mod.modRequest;
  mod.modResults = addDriveFeedback(mod.modResults, platformProjectRoot, projectName);
  return mod;
});
module.exports.addDriveFeedback = addDriveFeedback;
