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

  test('passport voice guide auto-explains when active, cancels on Stop, and makes zero network requests', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const mockState = {
        spokenTexts: [] as string[],
        cancelCalls: 0,
      }
      ;(window as unknown as { __voiceMock: typeof mockState }).__voiceMock = mockState

      Object.defineProperty(navigator, 'userActivation', {
        configurable: true,
        value: { hasBeenActive: true, isActive: true },
      })

      class MockUtterance {
        text: string
        lang = 'en-IN'
        rate = 1
        pitch = 1
        voice: SpeechSynthesisVoice | null = null
        onend: (() => void) | null = null
        onerror: ((ev: unknown) => void) | null = null
        constructor(text: string) {
          this.text = text
        }
      }

      ;(
        window as unknown as { SpeechSynthesisUtterance: typeof MockUtterance }
      ).SpeechSynthesisUtterance = MockUtterance

      const mockSynth = {
        getVoices: () => [
          {
            lang: 'en-IN',
            name: 'Microsoft Neerja Online (Natural)',
            default: true,
            localService: false,
            voiceURI: 'mock-en-in',
          },
          {
            lang: 'hi-IN',
            name: 'Microsoft Swara Online (Natural)',
            default: false,
            localService: false,
            voiceURI: 'mock-hi-in',
          },
        ],
        speak: (utterance: MockUtterance) => {
          mockState.spokenTexts.push(utterance.text)
        },
        cancel: () => {
          mockState.cancelCalls += 1
        },
        addEventListener: () => {},
        removeEventListener: () => {},
      }

      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        value: mockSynth,
      })
    })

    const guideRequests: string[] = []
    await page.goto('/passport?id=IND-EVB-2045', { waitUntil: 'networkidle' })
    page.on('request', (req) => {
      guideRequests.push(req.url())
    })

    await expect(
      page.getByText('Voice guide (rule-based, answers only from the passport)')
    ).toBeVisible()

    const caption = page.getByTestId('voice-guide-caption')
    await expect(caption).toContainText('IND-EVB-2045')
    await expect(caption).toContainText('demo estimate')

    // Auto-explain should start without clicking Replay
    await expect
      .poll(async () =>
        page.evaluate(
          () => (window as unknown as { __voiceMock: { spokenTexts: string[] } }).__voiceMock.spokenTexts.length
        )
      )
      .toBeGreaterThan(0)

    const cancelBefore = await page.evaluate(
      () => (window as unknown as { __voiceMock: { cancelCalls: number } }).__voiceMock.cancelCalls
    )
    await page.getByRole('button', { name: 'Stop' }).click()
    const cancelAfter = await page.evaluate(
      () => (window as unknown as { __voiceMock: { cancelCalls: number } }).__voiceMock.cancelCalls
    )
    expect(cancelAfter).toBeGreaterThan(cancelBefore)
    expect(guideRequests).toEqual([])
  })

  test('passport voice guide shows tap-to-hear banner when user activation is missing', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const mockState = {
        spokenTexts: [] as string[],
        cancelCalls: 0,
      }
      ;(window as unknown as { __voiceMock: typeof mockState }).__voiceMock = mockState

      Object.defineProperty(navigator, 'userActivation', {
        configurable: true,
        value: { hasBeenActive: false, isActive: false },
      })

      class MockUtterance {
        text: string
        lang = 'en-IN'
        rate = 1
        pitch = 1
        voice: SpeechSynthesisVoice | null = null
        onend: (() => void) | null = null
        onerror: ((ev: unknown) => void) | null = null
        constructor(text: string) {
          this.text = text
        }
      }

      ;(
        window as unknown as { SpeechSynthesisUtterance: typeof MockUtterance }
      ).SpeechSynthesisUtterance = MockUtterance

      const mockSynth = {
        getVoices: () => [
          {
            lang: 'en-IN',
            name: 'Mock English India',
            default: true,
            localService: true,
            voiceURI: 'mock-en-in',
          },
        ],
        speak: (utterance: MockUtterance) => {
          mockState.spokenTexts.push(utterance.text)
        },
        cancel: () => {
          mockState.cancelCalls += 1
        },
        addEventListener: () => {},
        removeEventListener: () => {},
      }

      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        value: mockSynth,
      })
    })

    await page.goto('/passport?id=IND-EVB-2045', { waitUntil: 'networkidle' })
    const banner = page.getByTestId('tap-to-hear-banner')
    await expect(banner).toBeVisible()
    await expect(banner).toContainText('Tap anywhere to hear the explanation')

    const spokenBefore = await page.evaluate(
      () => (window as unknown as { __voiceMock: { spokenTexts: string[] } }).__voiceMock.spokenTexts.length
    )
    expect(spokenBefore).toBe(0)

    // First pointer interaction starts speech and hides the banner
    await page.locator('body').click({ position: { x: 10, y: 10 } })
    await expect(banner).toBeHidden()
    await expect
      .poll(async () =>
        page.evaluate(
          () => (window as unknown as { __voiceMock: { spokenTexts: string[] } }).__voiceMock.spokenTexts.length
        )
      )
      .toBeGreaterThan(0)
  })
})
