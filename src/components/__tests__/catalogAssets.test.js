const fs = require("fs");
const path = require("path");

const file = fs.readFileSync(path.resolve(__dirname, "../catalogAssets.ts"), "utf8");
const names = Array.from(file.matchAll(/require\("\.\.\/\.\.\/assets\/catalog\/([\w.-]+)"\)/g), match => match[1]);

it("ships local brand marks and separate Sportback thumbnails", () => {
  for (const name of ["brand-audi.png", "brand-bmw.png", "brand-changan.png", "model-audi-a3.jpg", "model-audi-a3-sportback.jpg", "model-audi-q3-sportback.jpg"]) {
    expect(names).toContain(name);
  }
  expect(new Set(names).size).toBe(names.length);
  for (const name of names) expect(fs.statSync(path.resolve(__dirname,"../../../assets/catalog",name)).size).toBeGreaterThan(100);
});
