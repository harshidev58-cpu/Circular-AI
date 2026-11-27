# CircularAI India - Setup & Installation

## Quick Start (2 minutes)

### Prerequisites
- Node.js 18+ installed
- npm or yarn package manager

### Installation

```bash
# 1. Install dependencies
npm install

# 2. Run development server
npm run dev

# 3. Open in browser
# Navigate to http://localhost:3000
```

That's it! The demo will open with Battery IND-EVB-2045.

## Demo Navigation

### Recommended Flow for Presentations

1. **Start** at `/` - Meet the battery
2. **Click** "Watch Journey" - See complete lifecycle (auto-advances)
3. **Platform reveals** at `/dashboard` - Live AI activity
4. **Click** "AI Intelligence" in nav - Watch AI think (click "Start Analysis")
5. **Click** "Mission Control" in nav - The "wow" moment (click "Start Demo")
   - Watch for thermal alert at bottom-right
   - Click "View Analysis" when it appears

### Quick Links (Open directly)

- `/` - Home (Meet Battery)
- `/journey` - Circular Journey (auto-plays)
- `/dashboard` - Platform Dashboard
- `/passport` - Battery Passport
- `/intelligence` - AI Intelligence
- `/marketplace` - Marketplace
- `/logistics` - Reverse Logistics
- `/government` - Government Intelligence
- `/mission` - Mission Control

## For Development

### Project Structure

```
circularai-india/
├── app/                    # Next.js 14 app router
│   ├── page.tsx           # Home (Meet Battery)
│   ├── journey/           # Circular Journey
│   ├── dashboard/         # Platform Dashboard
│   ├── passport/          # Battery Passport
│   ├── intelligence/      # AI Intelligence
│   ├── marketplace/       # Marketplace
│   ├── logistics/         # Reverse Logistics
│   ├── government/        # Government Intelligence
│   ├── mission/           # Mission Control
│   ├── layout.tsx         # Root layout
│   └── globals.css        # Global styles
├── components/            # Reusable components
│   ├── Navbar.tsx
│   ├── KPICard.tsx
│   ├── IndiaMap.tsx
│   └── TimelineEvent.tsx
├── tailwind.config.js     # Tailwind configuration
├── package.json           # Dependencies
└── README.md             # Documentation
```

### Tech Stack

- **Framework**: Next.js 14 (App Router)
- **UI**: React 18
- **Styling**: Tailwind CSS
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **Language**: TypeScript

### Build for Production

```bash
# Build optimized production bundle
npm run build

# Start production server
npm run start
```

### Customization

#### Change Colors
Edit `tailwind.config.js`:
```javascript
colors: {
  primary: { ... },
  success: { ... },
  warning: { ... },
  critical: { ... },
}
```

#### Adjust Animation Speed
Edit timing in component files:
```typescript
transition={{ duration: 0.5 }}  // Adjust duration
```

#### Update Battery Data
Edit data in respective page components:
- Battery details: `/app/passport/page.tsx`
- Timeline events: `/app/dashboard/page.tsx`
- Journey steps: `/app/journey/page.tsx`

## Deployment

### Vercel (Recommended - 1 click)

1. Push to GitHub
2. Import project in Vercel
3. Deploy automatically
4. Share link with judges

### Other Platforms

**Netlify**:
```bash
npm run build
# Deploy the .next folder
```

**AWS/Azure**:
- Use Next.js Docker container
- Deploy to cloud platform of choice

## Performance

### Lighthouse Scores (Target)

- Performance: 95+
- Accessibility: 100
- Best Practices: 100
- SEO: 100

### Optimization Tips

1. **Images**: Use Next.js Image component
2. **Fonts**: Preload system fonts
3. **Animations**: Use GPU-accelerated properties
4. **Code Splitting**: Automatic with Next.js

## Browser Support

- Chrome 90+ ✓
- Safari 14+ ✓
- Firefox 88+ ✓
- Edge 90+ ✓

## Troubleshooting

### Port 3000 already in use
```bash
# Use different port
PORT=3001 npm run dev
```

### Animations not smooth
- Close other applications
- Use Chrome for best performance
- Ensure GPU acceleration enabled

### Build errors
```bash
# Clean install
rm -rf node_modules package-lock.json
npm install
```

## For Presentations

### Full Screen Mode
- Press `F11` (Windows) or `Cmd+Shift+F` (Mac)
- Hide browser tabs for clean demo

### Screen Recording
Recommended settings:
- 1920x1080 resolution
- 60fps for smooth animations
- Include audio for narration

### Live Demo Tips

1. **Pre-load** all pages before presentation
2. **Test wifi** connection
3. **Close** unnecessary browser tabs
4. **Disable** notifications
5. **Prepare** backup video recording

## Contact & Support

For technical issues or questions:
- Check `README.md` for overview
- Check `DEMO_GUIDE.md` for presentation flow
- Check `PRODUCT_VISION.md` for business context

---

**Ready to demo?**
```bash
npm run dev
```

Open http://localhost:3000 and start with Battery IND-EVB-2045.
