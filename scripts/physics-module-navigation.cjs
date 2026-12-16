const fs = require("node:fs");
const path = require("node:path");

function expectPhysicsModule(expect, group, simulation) {
  const root = path.resolve(__dirname, "..");
  const home = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const modules = fs.readFileSync(path.join(root, "physics", "modules.html"), "utf8");
  const physics = home.match(/<article\b[^>]*\bid="physics"[^>]*>[\s\S]*?<\/article>/)?.[0];
  expect(physics?.includes('href="physics/modules.html"'), "The homepage Physics card must link to its modules.");

  const sections = modules.match(/<section\b[^>]*>[\s\S]*?<\/section>/g) ?? [];
  const section = sections.find(markup => markup.split(">")[0].includes(`id="${group}"`));
  const links = section?.match(/<a\b[^>]*>[\s\S]*?<\/a>/g) ?? [];
  const link = links.find(markup => markup.includes(`href="../simulations/${simulation}"`));
  expect(link && /<span>[^<]+<\/span>/.test(link) && /<small>[^<]+<\/small>/.test(link),
    `The ${group} group must link to ${simulation} with a title and a description.`);
}

module.exports = { expectPhysicsModule };
