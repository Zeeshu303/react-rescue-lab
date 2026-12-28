"""Browser regression tests against the production preview.

Run npm run build, npm run preview in a separate terminal, then:
    python tests/browser_smoke.py
Optional SCREENSHOTS=1 writes screenshots of the real application to docs/.
Requires Python Playwright and a Chromium binary (CHROMIUM_PATH can override).
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE_URL = os.environ.get("BASE_URL", "http://127.0.0.1:4379/")
BROWSER = os.environ.get("CHROMIUM_PATH")
SHOTS = os.environ.get("SCREENSHOTS") == "1"
DOCS = Path(__file__).resolve().parents[1] / "docs"

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=BROWSER, headless=True, args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 1440, "height": 1024}, device_scale_factor=1)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(BASE_URL)
    expect(page.get_by_role("heading", name="Find the bug. Prove the fix.")).to_be_visible()
    expect(page.get_by_text("Overflow detected:", exact=False)).to_be_visible()
    assert page.get_by_test_id("product-viewport").evaluate("el => el.scrollWidth > el.clientWidth")
    if SHOTS:
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(120)
        page.screenshot(path=str(DOCS / "desktop-before.png"), full_page=True)
    page.get_by_role("button", name="After", exact=True).click()
    expect(page.get_by_text("No overflow:", exact=False)).to_be_visible()
    assert page.get_by_test_id("product-viewport").evaluate("el => el.scrollWidth <= el.clientWidth + 1")
    page.get_by_role("button", name="Add to bag").click()
    expect(page.get_by_text("Bag 1")).to_be_visible()
    page.get_by_role("button", name="Reset demo").click()
    expect(page.get_by_text("Bag 0")).to_be_visible()
    if SHOTS:
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(120)
        page.screenshot(path=str(DOCS / "desktop-after.png"), full_page=True)
    print("PASS: responsive overflow reproduction, fix, checkout interaction and reset")

    page.get_by_role("button", name="API error handling", exact=False).click()
    page.get_by_role("button", name="Simulate HTTP 503").click()
    expect(page.get_by_text("No tickets found")).to_be_visible()
    page.get_by_role("button", name="After", exact=True).click()
    page.get_by_role("button", name="Simulate HTTP 503").click()
    expect(page.get_by_role("alert")).to_contain_text("503")
    page.get_by_role("button", name="Retry request").click()
    expect(page.get_by_text("Checkout button overlap")).to_be_visible()
    expect(page.get_by_text("Mobile navigation spacing")).to_be_visible()
    print("PASS: API failure, error recovery and actual ticket rendering")

    page.get_by_role("button", name="Race condition", exact=False).click()
    page.get_by_role("button", name="Run overlapping searches").click()
    expect(page.get_by_text("Stale response:", exact=False)).to_be_visible()
    expect(page.get_by_label("Search query")).to_have_value("mouse")
    expect(page.get_by_text("Mechanical keyboard")).to_be_visible()
    page.get_by_role("button", name="After", exact=True).click()
    page.get_by_role("button", name="Run overlapping searches").click()
    expect(page.get_by_role("log")).to_contain_text("Stale 'keyboard' ignored")
    expect(page.get_by_text("Wireless mouse")).to_be_visible()
    expect(page.get_by_text("Consistent:", exact=False)).to_be_visible()
    assert page.get_by_text("Mechanical keyboard").count() == 0
    print("PASS: overlapping request race reproduced and stale request ignored")

    page.get_by_role("button", name="Form validation", exact=False).click()
    page.get_by_role("button", name="Send request").click()
    expect(page.get_by_text("Message accepted", exact=False)).to_be_visible()
    page.get_by_role("button", name="After", exact=True).click()
    page.get_by_role("button", name="Send request").click()
    expect(page.get_by_label("Full name")).to_be_focused()
    expect(page.get_by_text("Enter a valid email address.")).to_be_visible()
    expect(page.get_by_text("Message accepted", exact=False)).not_to_be_visible()
    page.get_by_role("button", name="Fill sample data").click()
    page.get_by_role("button", name="Send request").click()
    expect(page.get_by_text("Message accepted", exact=False)).to_be_visible()
    print("PASS: false success reproduced, invalid form blocked, valid sample accepted")

    page.set_viewport_size({"width":390,"height":844})
    page.get_by_role("button", name="Responsive layout", exact=False).click()
    page.get_by_role("button", name="After", exact=True).click()
    expect(page.get_by_text("No overflow:", exact=False)).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    if SHOTS:
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(120)
        page.screenshot(path=str(DOCS / "mobile-after.png"), full_page=True)
    assert not errors, errors
    print("PASS: actual mobile layout has no page-level overflow; no uncaught page errors")
    browser.close()
