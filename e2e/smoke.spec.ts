import { test, expect } from '@playwright/test'

const ALL_ROUTES = [
  '/',
  '/demo',
  '/scan',
  '/passport',
  '/intelligence',
  '/analysis',
  '/validation',
  '/economics',
  '/roadmap',
  '/about',
  '/dashboard',
  '/journey',
  '/battery-journey',
  '/energy',
  '/marketplace',
  '/logistics',
  '/government',
  '/command',
  '/mission',
]

test.describe('Smoke tests across all routes', () => {
  for (const route of ALL_ROUTES) {
    test(`renders ${route} without console or page errors`, async ({ page }) => {
      const consoleErrors: string[] = []
      const pageErrors: string[] = []

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text())
        }
      })
      page.on('pageerror', (err) => {
        pageErrors.push(err.message)
      })

      const response = await page.goto(route, { waitUntil: 'domcontentloaded' })
      expect(response?.status()).toBeLessThan(400)
      await page.waitForTimeout(400)

      expect(consoleErrors, `Console errors on ${route}`).toEqual([])
      expect(pageErrors, `Page errors on ${route}`).toEqual([])
    })
  }

  test('key pages render expected domain content', async ({ page }) => {
    await page.goto('/demo', { waitUntil: 'domcontentloaded' })
    await expect(page.getByText('Battery Triage Demo')).toBeVisible()
    await expect(page.getByText('Borderline case')).toBeVisible()
    await expect(page.getByText('TEST_REQUIRED').first()).toBeVisible()

    await page.goto('/passport', { waitUntil: 'domcontentloaded' })
    await expect(page.getByText('Battery Passport')).toBeVisible()
    await expect(page.getByText(/In plain words/i)).toBeVisible()
    await expect(page.getByText(/Technical details/i)).toBeVisible()

    await page.goto('/intelligence', { waitUntil: 'domcontentloaded' })
    await expect(page.getByText('Live AI Reasoning')).toBeVisible()
    await expect(page.getByText(/unsafe reuse costs 10x a wasted battery/i)).toBeVisible()

    await page.goto('/validation', { waitUntil: 'domcontentloaded' })
    await expect(page.getByText('Empirical Validation')).toBeVisible()
    await expect(page.getByText(/0\.23%/).first()).toBeVisible()

    await page.goto('/economics', { waitUntil: 'domcontentloaded' })
    await expect(page.getByText('Lifecycle Economics & Break-Even Sensitivity')).toBeVisible()
  })

  test('scan page falls back to front/available webcam when environment camera fails', async ({ page }) => {
    await page.addInitScript(() => {
      const canvas = document.createElement('canvas')
      canvas.width = 320
      canvas.height = 240
      const fakeStream = canvas.captureStream(10)

      const mediaDevices = {
        enumerateDevices: async () => [
          {
            deviceId: 'front-cam-1',
            kind: 'videoinput',
            label: 'Mock Front Camera',
            groupId: 'g1',
            toJSON() {
              return this
            },
          },
        ],
        getUserMedia: async (constraints: MediaStreamConstraints) => {
          const video = constraints?.video as MediaTrackConstraints | undefined
          if (video && typeof video === 'object' && video.facingMode === 'environment') {
            throw new DOMException('Environment camera unavailable', 'OverconstrainedError')
          }
          return fakeStream
        },
      }
      Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true,
        value: mediaDevices,
      })
    })

    await page.goto('/scan', { waitUntil: 'domcontentloaded' })
    await expect(
      page.getByText('Point camera at CircularTag QR code (fallback camera active)')
    ).toBeVisible({ timeout: 10000 })
  })
})
