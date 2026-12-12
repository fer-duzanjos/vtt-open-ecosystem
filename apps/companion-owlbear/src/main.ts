import OBR from "@owlbear-rodeo/sdk";
import "./style.css";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("Application root #app was not found.");
}

function render(title: string, rows: Array<[string, string]>, note?: string) {
  app.innerHTML = `
    <section class="panel">
      <header class="header">
        <div class="eyebrow">VTT OPEN ECOSYSTEM</div>
        <h1>${escapeHtml(title)}</h1>
      </header>
      <dl class="status-list">
        ${rows.map(([label, value]) => `
          <div class="status-row">
            <dt>${escapeHtml(label)}</dt>
            <dd>${escapeHtml(value)}</dd>
          </div>
        `).join("")}
      </dl>
      <p class="note">${escapeHtml(note ?? "Read-only prototype. No campaign or character data is read or changed.")}</p>
    </section>
  `;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

render("Starting", [["SDK", "Waiting for platform…"]]);

if (!OBR.isAvailable) {
  render("Standalone preview", [
    ["Platform", "Not detected"],
    ["SDK", OBR.isReady ? "Ready" : "Not initialized"],
  ], "Open this extension inside a supported room to inspect live status.");
} else {
  OBR.onReady(async () => {
    try {
      const sceneReady = await OBR.scene.isReady();
      const permissions = await OBR.room.getPermissions();

      render("Connection status", [
        ["Platform", "Connected"],
        ["Room", OBR.room.id ? "Available" : "Unavailable"],
        ["Scene", sceneReady ? "Ready" : "No active scene"],
        ["Permission entries", String(permissions.length)],
      ], "Permission count only. No player identities or campaign data are collected.");

      OBR.scene.onReadyChange((ready) => {
        const sceneStatus = app.querySelector<HTMLElement>('[data-scene-status]');
        if (sceneStatus) sceneStatus.textContent = ready ? "Ready" : "No active scene";
      });
    } catch {
      render("Limited access", [
        ["Platform", "Detected"],
        ["Status", "Could not read room/scene status"],
      ], "The SDK did not provide the expected read-only information. Check room access and extension permissions.");
    }
  });
}
