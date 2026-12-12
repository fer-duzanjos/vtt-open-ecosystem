import OBR from "@owlbear-rodeo/sdk";
import "./style.css";

const appElement = document.querySelector<HTMLDivElement>("#app");

if (!appElement) {
  throw new Error("Application root #app was not found.");
}

const app = appElement;

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

function render(title: string, rows: Array<[string, string]>, note: string) {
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
      <p class="note">${escapeHtml(note)}</p>
    </section>
  `;
}

render("Starting", [["SDK", "Waiting for platform…"]], "Waiting for the extension SDK.");

if (!OBR.isAvailable) {
  render("Standalone preview", [
    ["Platform", "Not detected"],
    ["SDK", OBR.isReady ? "Ready" : "Not initialized"],
  ], "Open this extension inside a supported room to inspect live status.");
} else {
  OBR.onReady(async () => {
    let permissionCount = "Unavailable";

    const refreshStatus = async () => {
      try {
        const [sceneReady, permissions] = await Promise.all([
          OBR.scene.isReady(),
          OBR.room.getPermissions(),
        ]);
        permissionCount = String(permissions.length);

        render("Connection status", [
          ["Platform", "Connected"],
          ["Room", OBR.room.id ? "Available" : "Unavailable"],
          ["Scene", sceneReady ? "Ready" : "No active scene"],
          ["Permission entries", permissionCount],
        ], "Read-only diagnostic. No player identities, character data, or campaign records are collected.");
      } catch {
        render("Limited access", [
          ["Platform", "Detected"],
          ["Permission entries", permissionCount],
          ["Status", "Room/scene status unavailable"],
        ], "The SDK did not provide the expected read-only information. Check room access and extension permissions.");
      }
    };

    await refreshStatus();
    OBR.scene.onReadyChange(() => {
      void refreshStatus();
    });
    OBR.room.onPermissionsChange(() => {
      void refreshStatus();
    });
  });
}
