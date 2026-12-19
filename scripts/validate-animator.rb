# Validate the copied lesson, including links as resolved from the installed tree.
require 'yaml'
require 'pathname'
root = Pathname(ARGV.fetch(0)).realpath
entry = root.join('SKILL.md').read(encoding: 'UTF-8')
header = entry.match(/\A---\n(.*?)\n---\n(.+)\z/m) or abort 'missing skill frontmatter or body'
meta = YAML.safe_load(header[1])
abort 'invalid skill name' unless meta.fetch('name') == 'asdtoon-animator' && root.basename.to_s == meta['name']
description = meta.fetch('description')
abort 'invalid description' unless description.is_a?(String) && description.strip.size.between?(1, 1024)
%w[examples/probe.ts examples/roll.ts examples/frustration.ts assets/delivery-sheet.png examples/delivery.ts examples/fixtures/delivery.ts].each do |file|
  abort "missing lesson file: #{file}" unless root.join(file).file?
end
[root.join('SKILL.md'), *root.glob('references/*.md'), *root.glob('examples/*.md')].each do |doc|
  doc.read(encoding: 'UTF-8').scan(/\]\(([^)]+)\)/).flatten.each do |link|
    path = doc.dirname.join(link).cleanpath
    abort "invalid local link in #{doc.basename}: #{link}" unless path.file? && path.realpath.to_s.start_with?(root.to_s + '/')
  end
end
