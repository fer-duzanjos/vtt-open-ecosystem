import { expect, test } from "@playwright/test";
import { signUp } from "./helpers.ts";

test("a GM creates a campaign, a player joins by link and creates a character", async ({ browser }) => {
  const gmContext = await browser.newContext();
  const gm = await gmContext.newPage();
  await gm.goto("/");
  await expect(gm.getByRole("button", { name: "Entrar com Discord" })).toBeVisible();
  await signUp(gm, "Mestre Rui");

  await expect(gm.getByRole("heading", { name: "Minhas campanhas" })).toBeVisible();
  await expect(gm.getByText("Você ainda não está em nenhuma campanha.")).toBeVisible();
  await gm.getByRole("button", { name: "Nova campanha" }).click();
  await gm.getByLabel("Nome da campanha").fill("A Maldição de Strahd");
  await gm.getByLabel("Edição padrão").selectOption("dnd5e-2014");
  await gm.getByRole("button", { name: "Criar campanha" }).click();

  await expect(gm.getByRole("heading", { name: "A Maldição de Strahd" })).toBeVisible();
  await expect(gm.getByText("Você é o mestre")).toBeVisible();
  await gm.getByRole("button", { name: "Gerar link de convite" }).click();
  const inviteUrl = await gm.getByLabel("Link de convite").inputValue();
  expect(inviteUrl).toMatch(/\/convite\/[0-9a-f]{64}$/);
  await expect(gm.getByRole("list", { name: "Links ativos" }).getByRole("listitem")).toHaveCount(1);

  const playerContext = await browser.newContext();
  const player = await playerContext.newPage();
  await player.goto(new URL(inviteUrl).pathname);
  await signUp(player, "Bia");
  await expect(player.getByText("Você foi convidado para")).toContainText("A Maldição de Strahd");
  await player.getByRole("button", { name: "Entrar na campanha" }).click();

  await expect(player.getByRole("heading", { name: "A Maldição de Strahd" })).toBeVisible();
  await expect(player.getByText("Você é jogador")).toBeVisible();
  await expect(player.getByRole("button", { name: "Gerar link de convite" })).toHaveCount(0);
  const newCharacter = player.getByRole("form", { name: "Novo personagem" });
  await newCharacter.getByLabel("Nome do personagem").fill("Aria");
  await newCharacter.getByLabel("Edição").selectOption("dnd5e-2024");
  await newCharacter.getByRole("button", { name: "Criar personagem" }).click();
  const playerCharacters = player.getByRole("list", { name: "Personagens" });
  await expect(playerCharacters).toContainText("Aria");
  await expect(playerCharacters).toContainText("D&D 5e (2024) · seu");

  await gm.reload();
  const members = gm.getByRole("list", { name: "Membros" });
  await expect(members).toContainText("Mestre Rui");
  await expect(members).toContainText("Bia");
  await expect(gm.getByRole("list", { name: "Personagens" })).toContainText("D&D 5e (2024) · Bia");

  await player.goto("/");
  await expect(player.getByRole("list", { name: "Campanhas" })).toContainText("Jogador · D&D 5e (2014)");

  await gmContext.close();
  await playerContext.close();
});

test("a revoked invite link no longer works", async ({ browser }) => {
  const gmContext = await browser.newContext();
  const gm = await gmContext.newPage();
  await gm.goto("/");
  await signUp(gm, "Mestre");
  await gm.getByRole("button", { name: "Nova campanha" }).click();
  await gm.getByLabel("Nome da campanha").fill("Campanha fechada");
  await gm.getByRole("button", { name: "Criar campanha" }).click();
  await gm.getByRole("button", { name: "Gerar link de convite" }).click();
  const inviteUrl = await gm.getByLabel("Link de convite").inputValue();
  await gm.getByRole("button", { name: "Cancelar link" }).click();
  await expect(gm.getByRole("list", { name: "Links ativos" })).toHaveCount(0);

  const playerContext = await browser.newContext();
  const player = await playerContext.newPage();
  await player.goto(new URL(inviteUrl).pathname);
  await signUp(player, "Curioso");
  await expect(player.getByRole("heading", { name: "Convite inválido" })).toBeVisible();
  await expect(player.getByRole("alert")).toContainText("expirou ou foi cancelado");

  await gmContext.close();
  await playerContext.close();
});

test("someone who is not in a campaign cannot open it", async ({ browser }) => {
  const ownerContext = await browser.newContext();
  const owner = await ownerContext.newPage();
  await owner.goto("/");
  await signUp(owner, "Dona");
  await owner.getByRole("button", { name: "Nova campanha" }).click();
  await owner.getByLabel("Nome da campanha").fill("Segredo");
  await owner.getByRole("button", { name: "Criar campanha" }).click();
  await expect(owner.getByRole("heading", { name: "Segredo" })).toBeVisible();
  const campaignPath = new URL(owner.url()).pathname;

  const strangerContext = await browser.newContext();
  const stranger = await strangerContext.newPage();
  await stranger.goto(campaignPath);
  await signUp(stranger, "Estranho");
  await expect(stranger.getByRole("heading", { name: "Campanha não encontrada" })).toBeVisible();
  await expect(stranger.getByText("Segredo")).toHaveCount(0);

  await ownerContext.close();
  await strangerContext.close();
});
