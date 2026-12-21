// Export and import. The progress lives in one browser on one computer. A file lets you
// move it, and protects you when browser data gets deleted.

byId("export").addEventListener("click", () => {
  const file = new Blob([store.toJson()], { type: "application/json" }); // a file in memory
  const link = element("a", { href: URL.createObjectURL(file), download: `javascript-progress-${dayKey(new Date())}.json` });
  link.click(); // the browser saves it to your downloads
  setTimeout(() => URL.revokeObjectURL(link.href), 1000); // give the memory back
});

byId("import").addEventListener("click", () => byId("import-file").click());

byId("import-file").addEventListener("change", async (event) => {
  const [file] = event.target.files;
  event.target.value = ""; // so that the same file can be chosen again
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const count = store.clean(data).size;
    if (count === 0) throw new Error("no progress inside");
    // It replaces everything, so ask first when there is something to lose.
    if (store.done.size > 0 && !confirm(`Replace your ${store.done.size} ticks with the ${count} ticks from this file?`)) return;
    store.replace(data);
  } catch {
    alert("This file does not contain any progress.");
  }
});
