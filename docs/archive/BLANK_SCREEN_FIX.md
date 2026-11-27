# Blank Screen Fix

## The Issue
The homepage was showing blank because Framer Motion animations started with `opacity: 0`, and if JavaScript didn't hydrate properly, the content remained invisible.

## The Fix Applied
Changed all `initial={{ opacity: 0 }}` to `initial={false}` in `app/page.tsx`. This ensures content is visible immediately, even before animations load.

## To Fix the Blank Screen Now:

### Step 1: Stop the Current Dev Server
Press `Ctrl+C` in your terminal where `npm run dev` is running.

### Step 2: Clear Next.js Cache
```bash
rm -rf .next
```

### Step 3: Restart Dev Server
```bash
npm run dev
```

### Step 4: Hard Refresh Browser
- **Chrome/Edge**: Press `Cmd+Shift+R` (Mac) or `Ctrl+Shift+R` (Windows)
- **Safari**: Press `Cmd+Option+R`
- **Firefox**: Press `Cmd+Shift+R` (Mac) or `Ctrl+F5` (Windows)

### Step 5: Check Browser Console
If still blank, open Developer Tools:
- Press `F12` or `Cmd+Option+I` (Mac)
- Look for any red error messages
- Check the Console and Network tabs

## Common Causes of Blank Screen:

### 1. **Browser Cache**
Solution: Hard refresh with `Cmd+Shift+R`

### 2. **Framer Motion Not Loading**
Solution: Check if `node_modules` has framer-motion:
```bash
ls node_modules/framer-motion
```
If not found:
```bash
npm install framer-motion
```

### 3. **Tailwind CSS Not Compiling**
Solution: Check if CSS file exists:
```bash
ls .next/static/css/
```
If empty, restart dev server

### 4. **Port Conflict**
Solution: Use a different port:
```bash
PORT=3001 npm run dev
```

### 5. **JavaScript Disabled**
Check if JavaScript is enabled in your browser settings.

## Quick Test

After restarting, you should see:
- White background
- Black text saying "Meet Battery IND-EVB-2045"
- Battery icon
- Blue "Watch Journey" button

If you see this, the fix worked! ✅

## Still Blank?

Try this minimal test:

1. Open `app/page.tsx`
2. Temporarily replace everything with:

```tsx
export default function HomePage() {
  return (
    <div style={{ padding: '50px' }}>
      <h1 style={{ color: 'black', fontSize: '48px' }}>
        CircularAI India Test
      </h1>
      <p style={{ color: 'gray' }}>
        If you see this, Next.js is working!
      </p>
    </div>
  )
}
```

3. Save and refresh
4. If you see the test message, restore the original file
5. The issue is likely browser caching

## Need More Help?

**Check these:**
- Is Node.js version 18 or higher? `node --version`
- Are dependencies installed? `ls node_modules | wc -l` (should be > 100)
- Is dev server actually running? Check terminal for "Ready" message
- Try opening in incognito/private browser window

---

**The fix has been applied. Now restart your dev server and hard refresh your browser!**
