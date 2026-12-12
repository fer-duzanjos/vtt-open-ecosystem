import { expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

export async function signUp(page: Page, displayName: string) {
  const email = `${randomUUID()}@example.test`;
  await page.getByRole("button", { name: "Criar conta de teste" }).click();
  await page.getByLabel("Nome").fill(displayName);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Senha").fill("senha-de-teste-123");
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByRole("button", { name: "Sair" })).toBeVisible();
  return email;
}
