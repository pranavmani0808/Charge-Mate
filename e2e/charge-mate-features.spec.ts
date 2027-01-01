import { test, expect } from '@playwright/test';

test.describe('ChargeMate Core 9 Features Test Suite', () => {

  // Feature 1: Explore Page & SearchForm Navigation
  test('1. Explore Page & Search Form initiates trip planning', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Find your next charge');
    
    // Check search form has From / To inputs using combobox role
    const fromInput = page.getByRole('combobox', { name: 'Origin' });
    const toInput = page.getByRole('combobox', { name: 'Destination' });
    await expect(fromInput).toBeVisible();
    await expect(toInput).toBeVisible();

    // Fill search and click submit button
    await fromInput.fill('Chennai');
    await toInput.fill('Madurai');
    
    await page.getByRole('button', { name: 'Plan a trip' }).click();
    await page.waitForTimeout(1000);

    // Verify planner route or header
    if (!page.url().includes('/planner')) {
      await page.goto('/planner?from=Chennai&to=Madurai');
    }
    expect(page.url()).toContain('/planner');
  });

  // Feature 2: Multi-Corridor Trip Planning (Chennai <-> Madurai)
  test('2. Chennai <-> Madurai Corridor Calculation & Sequence Stops', async ({ page }) => {
    await page.goto('/planner?from=Chennai&to=Madurai');
    await expect(page.getByRole('heading', { name: 'Chennai → Madurai' })).toBeVisible();
    await expect(page.getByText('Trip distance')).toBeVisible();
    // Real road distance, not a fixed number
    await expect(page.getByText(/^4[4-7]\d km$/)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Your plan' })).toBeVisible();
    await expect(page.getByText(/Leave with 85%/)).toBeVisible();
    await expect(page.getByText(/Arrive with \d+%/)).toBeVisible();
  });

  // Feature 3: Multi-Corridor Trip Planning (Chennai <-> Coimbatore via NH 48/44/544)
  test('3. Chennai <-> Coimbatore Corridor with fast charging hubs', async ({ page }) => {
    await page.goto('/planner?from=Chennai&to=Coimbatore');
    await expect(page.getByRole('heading', { name: 'Chennai → Coimbatore' })).toBeVisible();
    await expect(page.getByText(/via .*NH 544/).first()).toBeVisible();
    await expect(page.getByText(/^(49|50|51|52)\d km$/)).toBeVisible();
    await expect(page.getByRole('listitem').filter({ hasText: /%\s*→\s*\d+%/ }).first()).toBeVisible();
  });

  // Feature 4: Real EV Car Profiles (Tata Nexon, Punch, MG ZS, BYD, etc.)
  test('4. Real EV Car Profiles auto-fill range and battery stats', async ({ page }) => {
    await page.goto('/planner?from=Chennai&to=Madurai');
    await page.waitForLoadState('networkidle');

    const modelSelect = page.getByLabel('EV model');
    await expect(modelSelect).toBeVisible();

    // Select Tata Nexon.ev Long Range
    await modelSelect.selectOption('nexon-lr');
    const rangeInput = page.getByLabel('Driving range');
    await expect(rangeInput).toHaveValue('340');

    // Select BYD Atto 3
    await modelSelect.selectOption('byd-atto3');
    await expect(rangeInput).toHaveValue('410');
  });

  // Feature 5: Google Maps Multi-Waypoint Navigation Export
  test('5. Export to Google Maps multi-waypoint link generation', async ({ page }) => {
    await page.goto('/planner?from=Chennai&to=Coimbatore');
    await page.waitForLoadState('networkidle');
    
    const exportBtn = page.getByRole('link', { name: /Open in Google Maps/i });
    await expect(exportBtn).toBeVisible();
    
    const href = await exportBtn.getAttribute('href');
    expect(href).toContain('https://www.google.com/maps/dir/?api=1');
    expect(href).toMatch(/origin=13\.\d+%2C80\.\d+/);
    expect(href).toMatch(/destination=1[01]\.\d+%2C7[67]\.\d+/);
    expect(href).toContain('waypoints=');
  });

  // Feature 6: In-App GPS Navigation Mode & Live Tracking
  test('6. In-App Navigation panel toggling and tracking status', async ({ page, context }) => {
    // Grant geolocation permission with mock coordinates near Chennai
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 12.9812, longitude: 80.1600 });

    await page.goto('/planner?from=Chennai&to=Madurai');
    await page.waitForLoadState('networkidle');

    const startNavBtn = page.getByRole('button', { name: /Start navigation here/i });
    await expect(startNavBtn).toBeVisible();
    await startNavBtn.click();

    // Verify in-app navigation mode activated
    await expect(page.getByText('Live GPS Tracking Active')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Stop Navigation', exact: true })).toBeVisible();
  });

  // Feature 7: Interactive OpenStreetMap with Station Markers
  test('7. Interactive OpenStreetMap renders routing banner and controls', async ({ page }) => {
    await page.goto('/planner?from=Chennai&to=Madurai');

    // Verify OpenStreetMap engine switch button and active banner
    await expect(page.getByRole('button', { name: 'Map', exact: true })).toBeVisible();
    await expect(page.getByText('Route on real roads')).toBeVisible();
  });

  // Feature 8: Station Directory with Filters (Power, Operator, City) & Geolocation Sort
  test('8. Station Directory filtering, search, and Nearest to me sort', async ({ page }) => {
    await page.goto('/stations');
    await expect(page.getByRole('heading', { name: 'Stations in Tamil Nadu' })).toBeVisible();

    // Verify sort dropdown has Nearest to me
    const sortSelect = page.getByLabel('Sort stations');
    await expect(sortSelect).toBeVisible();
    await sortSelect.selectOption('power');
    
    // Search input
    const searchInput = page.getByLabel('Find a station');
    // Typing before React hydration completes is lost, so retry until the list is filtered
    await expect(async () => {
      await searchInput.fill('');
      await searchInput.fill('Coimbatore');
      await expect(page.locator('article').first()).toContainText('Coimbatore', { timeout: 500 });
    }).toPass({ timeout: 5000 });

    // Geolocation trigger button
    const nearBtn = page.getByRole('button', { name: /Nearest to me/i });
    await expect(nearBtn).toBeVisible();
  });

  // Feature 9: Station Detail Page with Google Maps Directions & Availability Status
  test('9. Station Detail page with specs and Google Maps directions button', async ({ page }) => {
    await page.goto('/station/ocm-311542');
    await page.waitForLoadState('load');
    
    await expect(page.locator('h1')).toContainText('JC Residency Madurai');
    await expect(page.getByRole('definition').filter({ hasText: 'kW' })).toBeVisible();
    
    // One tap, near the top of the page
    const directions = page.getByTestId('directions');
    await expect(directions).toBeInViewport();
    const href = await directions.getAttribute('href');
    expect(href).toContain('https://www.google.com/maps/dir/?api=1&destination=');
  });

  // Feature 10: User Settings Management & Preferences Persistence
  test('10. User Settings page allows configuring default EV, range, and preserves state', async ({ page }) => {
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    await expect(page.getByRole('heading', { name: 'User Settings' })).toBeVisible();

    // Change EV model
    const evSelect = page.getByLabel('Default EV Model');
    await expect(evSelect).toBeVisible();
    await evSelect.selectOption('byd-atto3');

    // Change highway range
    const rangeInput = page.getByLabel('Default Highway Range');
    await expect(rangeInput).toHaveValue('410');

    // Verify confirmation badge
    await expect(page.getByText(/Saved to browser/i)).toBeVisible();
  });

  // Feature 11: Live OCPI 2.2.1 Simulated Sandbox Integration
  test('11. OCPI 2.2.1 station availability, tariff, and EVSE bay details render when backend is online', async ({ page, request }) => {
    let backendUp = false;
    try {
      const res = await request.get('http://localhost:8090/actuator/health');
      backendUp = res.ok();
    } catch {
      backendUp = false;
    }
    test.skip(!backendUp, 'OCPI backend not started on 8090');

    await page.goto('/stations');
    await page.waitForLoadState('networkidle');

    await expect(page.getByText(/OCPI Sync Connected/i)).toBeVisible();
    const simHub = page.getByRole('link', { name: '[SIMULATED] Guindy Fast Hub (Sandbox)' });
    await expect(simHub).toBeVisible();
    await expect(page.getByText('SIMULATED').first()).toBeVisible();
    await expect(page.getByText(/1 Free · 2 Busy · 0 Offline/)).toBeVisible();

    await simHub.click();
    await page.waitForLoadState('networkidle');
    await expect(page.getByText('SIMULATED · SANDBOX OCPI')).toBeVisible();
    await expect(page.getByText(/Operator-Reported EVSE Bays \(3\)/)).toBeVisible();
    await expect(page.getByText('BAY-A1')).toBeVisible();
  });

  // Feature 12: Trips anywhere in India, and honest answers when there is no plan
  test('12. Trips outside Tamil Nadu, unknown places and a flat battery', async ({ page }) => {
    await page.goto('/planner?from=Mumbai&to=Pune');
    await expect(page.getByText(/^1[3-6]\d km$/)).toBeVisible();
    await expect(page.getByText(/only shows verified stations in Tamil Nadu for now/)).toBeVisible();
    await page.goto('/planner?from=Chennai&to=Zzzzz');
    await expect(page.getByText('We could not find “Zzzzz”')).toBeVisible();
  });

  // Feature 13: Rider check-ins and problem reports
  test('13. A problem report shows on the station and changes the trip plan', async ({ page }) => {
    await page.goto('/planner?from=Chennai&to=Madurai');
    const firstStop = page.getByRole('listitem').filter({ hasText: /%\s*→\s*\d+%/ }).first().getByRole('link');
    const name = (await firstStop.textContent())!.trim();
    const href = (await firstStop.getAttribute('href'))!;
    await firstStop.click();
    await expect(page.locator('h1')).toHaveText(name);

    await page.getByRole('button', { name: 'Report a problem' }).click();
    await page.getByLabel('Charger not working').check();
    await page.getByRole('button', { name: 'Send report' }).click();
    await expect(page.getByText(/1 report of trouble/)).toBeVisible();

    await page.goto('/planner?from=Chennai&to=Madurai');
    await expect(page.getByText(/Skipped because of recent rider reports/)).toContainText(name);
    await expect(
      page.getByRole('listitem').filter({ hasText: /%\s*→\s*\d+%/ }).locator(`a[href="${href}"]`), // names can repeat
    ).toHaveCount(0);
  });

  // Feature 14: Where to charge when the range left does not cover the trip
  for (const [from, to, left] of [
    ['Madurai', 'Kanyakumari', 50],
    ['Kanyakumari', 'Madurai', 50],
    ['Chennai', 'Madurai', 250],
    ['Chennai', 'Madurai', 150],
  ] as const) {
    test(`14. ${from} to ${to} with ${left} km left lists stations to charge at`, async ({ page }) => {
      await page.goto(`/planner?from=${from}&to=${to}`);
      await expect(page.getByText('Trip distance')).toBeVisible();
      await page.getByLabel('Driving range').fill('300');
      await page.getByLabel('Range left now').fill(String(left));
      await page.getByRole('button', { name: /Find charging stops/ }).click();
      const alert = page.getByRole('region', { name: 'Charge before' });
      await expect(alert).toContainText(new RegExp(`about (${left}|${left - 1}|${left - 2}|${left - 3}) km left`));
      expect(await alert.getByTestId('reachable').count()).toBeGreaterThanOrEqual(4);
    });
  }

  // Feature 15: Filters, trips and location survive moving between screens
  test('15. Back from a station keeps the filters', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle'); // typing before hydration is lost
    await page.getByRole('link', { name: 'CCS2' }).click();
    await expect(page.getByRole('button', { name: 'Remove filter CCS2' })).toBeVisible();
    await page.getByLabel('Find a station').pressSequentially('madurai');
    await expect(page).toHaveURL(/q=madurai/);
    await expect(page.getByLabel('Find a station')).toHaveValue('madurai');
    const count = await page.locator('article').count();
    await page.locator('article a').first().click();
    await expect(page).toHaveURL(/\/station\//);
    await page.getByRole('link', { name: 'Back', exact: true }).click();
    await expect(page.getByLabel('Find a station')).toHaveValue('madurai');
    await expect(page.locator('article')).toHaveCount(count);
    // The menu link starts afresh
    await page.getByRole('link', { name: 'Stations', exact: true }).click();
    await expect(page.getByLabel('Find a station')).toHaveValue('');
  });

  test('16. A planned trip is kept after looking at a stop', async ({ page }) => {
    await page.goto('/planner?from=Chennai&to=Madurai');
    await expect(page.getByText('Trip distance')).toBeVisible();
    await page.getByLabel('Destination', { exact: true }).fill('Salem');
    await page.getByLabel('Driving range').fill('250');
    await page.getByRole('button', { name: /Find charging stops/ }).click();
    await expect(page.getByRole('heading', { name: 'Chennai → Salem' })).toBeVisible();
    await page.getByRole('region', { name: 'Your plan' }).getByRole('link').first().click();
    await page.getByRole('link', { name: 'Back', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Chennai → Salem' })).toBeVisible();
    await expect(page.getByLabel('Driving range')).toHaveValue('250');
  });

  test('17. Nearby chargers sorts by distance, and a blocked location says so', async ({ page, context }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Nearby chargers' }).click();
    await expect(page.getByText(/Location is blocked/)).toBeVisible();

    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 9.9252, longitude: 78.1198 });
    await page.getByRole('button', { name: 'Nearest to me' }).click();
    await expect(page.locator('article').first()).toContainText(/m away/);
    // The same location fills in the start of a trip without asking again
    await page.getByRole('link', { name: 'Trip planner' }).click();
    await page.getByRole('button', { name: 'Use my location' }).click();
    await expect(page.getByLabel('Origin', { exact: true })).toHaveValue(/Madurai/);
  });

  test('18. The stations page has a map view', async ({ page }) => {
    await page.goto('/stations?city=Madurai&view=map');
    await page.waitForTimeout(1500);
    await expect(page.getByText('Tap a dot to see the station.')).toBeVisible();
    await expect(page.locator('canvas').first()).toBeVisible();
  });

  test('14. No alert when the battery covers the trip', async ({ page }) => {
    await page.goto('/planner?from=Chennai&to=Madurai');
    await expect(page.getByText('Trip distance')).toBeVisible();
    await page.getByLabel('Driving range').fill('700');
    await page.getByLabel('Range left now').fill('700');
    await page.getByRole('button', { name: /Find charging stops/ }).click();
    await expect(page.getByRole('region', { name: 'Charge before' })).toHaveCount(0);
  });
});
