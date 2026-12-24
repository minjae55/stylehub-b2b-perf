import {expect, test, type Page} from "@playwright/test";

// 데모 빌드(VITE_DEMO_MODE=true) 로그인 화면의 데모 계정 버튼
const LOGIN_BUTTONS = {
  buyer: "구매자로 둘러보기",
  seller: "판매자로 둘러보기",
};

const PAGES = {
  buyer: ["/buyer", "/buyer/orders", "/buyer/quotes", "/buyer/contracts", "/buyer/my-sourcing", "/cart", "/negotiations"],
  seller: ["/seller", "/seller/orders", "/seller/quotes", "/seller/products", "/seller/sourcing-requests"],
};

async function expectPageRenders(page: Page, path: string) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto(path);
  await page.waitForLoadState("networkidle");

  await expect(page.getByText("화면을 불러오지 못했어요")).toHaveCount(0);
  await expect(page).not.toHaveURL(/\/auth/);
  expect(errors, `${path}에서 난 JS 오류`).toEqual([]);
}

test("로그인 화면", async ({page}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/auth");
  await expect(page.getByRole("button", {name: LOGIN_BUTTONS.buyer})).toBeVisible();
  expect(errors).toEqual([]);
});

for (const role of ["buyer", "seller"] as const) {
  test.describe(role, () => {
    // 화면은 쿠키와 함께 localStorage의 로그인 흔적을 보므로 실제 로그인 화면으로 로그인한다
    test.beforeEach(async ({page}) => {
      await page.goto("/auth");
      await page.getByRole("button", {name: LOGIN_BUTTONS[role]}).click();
      await expect(page).not.toHaveURL(/\/auth/);
      await page.waitForLoadState("networkidle");
    });

    for (const path of PAGES[role]) {
      test(path, async ({page}) => {
        await expectPageRenders(page, path);
      });
    }
  });
}
