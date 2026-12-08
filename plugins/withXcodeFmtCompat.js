const { withPodfile } = require("expo/config-plugins");

const marker = "AVTOVOZOM_FMT_XCODE26_COMPAT";
const ruby = `
    # ${marker}: fmt 11 consteval is rejected by Apple Clang 21.
    if \`xcodebuild -version\`.match?(/Xcode (2[6-9]|[3-9][0-9])\\./)
      fmt_header = File.join(Pod::Config.instance.installation_root, 'Pods', 'fmt', 'include', 'fmt', 'base.h')
      if File.file?(fmt_header)
        content = File.read(fmt_header)
        unless content.include?('// ${marker}')
          needle = "#if FMT_USE_CONSTEVAL\\n#  define FMT_CONSTEVAL consteval"
          raise 'fmt header changed; review Xcode compatibility before building' unless content.include?(needle)
          override = "// ${marker}\\n#undef FMT_USE_CONSTEVAL\\n#define FMT_USE_CONSTEVAL 0\\n"
          permissions = File.stat(fmt_header).mode
          File.chmod(permissions | 0200, fmt_header)
          begin
            File.write(fmt_header, content.sub(needle, override + needle))
          ensure
            File.chmod(permissions, fmt_header)
          end
        end
      end
    end
`;

function updatePodfile(contents) {
  if (contents.includes(marker)) return contents;
  const anchor = /react_native_post_install\([\s\S]*?\n\s*\)/g;
  const matches = contents.match(anchor);
  if (!matches || matches.length !== 1) throw new Error("Expected one React Native post-install hook");
  return contents.replace(anchor, (text) => text + "\n" + ruby);
}

module.exports = (config) => withPodfile(config, (result) => {
  result.modResults.contents = updatePodfile(result.modResults.contents);
  return result;
});
module.exports.updatePodfile = updatePodfile;
