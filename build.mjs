// Optional offline build. The bundled HTML already runs without Node.
import {readFileSync,writeFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const read = file => readFileSync(new URL(file,import.meta.url),"utf8").trim();
const write = (file,content) => writeFileSync(new URL(file,import.meta.url),content);
const escape = s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const sources=["planner.js","accounts.js","art.js","checks.js","app.js"];
const program=sources.map(read).join("\n\n");
if (/<\/script/i.test(program)) throw Error("Unexpected closing script tag in source.");
const html=`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>PantryPal • Food drive volunteers</title>
  <style id="style">
${read("styles.css")}
  </style>
</head>
<body>
<template id="layout">
  <a href="#main" class="skip">Skip to content</a>
  <header><div id="top" class="wrap"></div></header>
  <div id="warning" class="wrap" role="alert" hidden></div>
  <main id="main" class="wrap" tabindex="-1"></main>
  <footer class="wrap" id="foot"></footer>
  <dialog id="modal" aria-labelledby="modalTitle"></dialog>
  <div id="notice" role="status" aria-live="polite"></div>
</template>
<noscript>Enable JavaScript in a current browser to run PantryPal.</noscript>
<div hidden id="guide">${escape(read("Guide.txt"))}</div>
<script id="program">
document.body.append(document.getElementById("layout").content.cloneNode(true));
${program}
</script>
</body>
</html>
`;
const logo=runInNewContext(read("art.js")+"\nArt.brand()");
write("logo.svg",logo);
write("PantryPal.html",html);
console.log("Built PantryPal.html and logo.svg");
