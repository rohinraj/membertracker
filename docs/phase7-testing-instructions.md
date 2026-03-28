# Phase 7 - Testing Instructions

## Prerequisites
- Backend server running on http://localhost:5000
- Frontend dev server running on http://localhost:5174
- Database with admin user seeded

## Testing the Authentication Flow

### 1. Access the Application
Open your browser and navigate to:
```
http://localhost:5174
```

You should be automatically redirected to the login page.

### 2. Test Unauthenticated Access
Try accessing protected routes directly:
```
http://localhost:5174/dashboard
http://localhost:5174/members
http://localhost:5174/tasks
```

**Expected Result:** All should redirect to `/login`

### 3. Test Login Form Validation

**Test Invalid Email:**
1. Enter an invalid email (e.g., "test")
2. Enter any password
3. Click "Sign In"

**Expected Result:** Red error message "Invalid email address"

**Test Short Password:**
1. Enter a valid email
2. Enter a password with less than 6 characters (e.g., "123")
3. Click "Sign In"

**Expected Result:** Red error message "Password must be at least 6 characters"

**Test Empty Fields:**
1. Leave both fields empty
2. Click "Sign In"

**Expected Result:** Error messages for both fields

### 4. Test Failed Login
1. Enter email: `admin@membertracker.com`
2. Enter wrong password: `wrongpassword`
3. Click "Sign In"

**Expected Result:** Red error banner with "Invalid credentials" or similar message

### 5. Test Successful Login
1. Enter email: `admin@membertracker.com`
2. Enter password: `admin123`
3. Click "Sign In"

**Expected Results:**
- Loading state ("Signing in..." button text)
- Redirect to `/dashboard`
- Dashboard displays "Welcome, System Administrator!"
- Role badge shows "Admin"
- Navigation bar appears with all menu items
- Quick action buttons visible

### 6. Test Protected Routes
While logged in, navigate to:
```
http://localhost:5174/dashboard - ✅ Should work
http://localhost:5174/members   - ✅ Should work (placeholder)
http://localhost:5174/tasks     - ✅ Should work (placeholder)
http://localhost:5174/teams     - ✅ Should work (placeholder)
http://localhost:5174/users     - ✅ Should work (Admin only)
```

### 7. Test Role-Based Access

**As Admin (current login):**
- Click "Users" in navigation
- **Expected Result:** Access granted, page displays

**To test as TeamCaptain (requires database setup):**
1. Logout
2. Login with TeamCaptain credentials
3. Try to access `/users`
4. **Expected Result:** Redirected to `/forbidden` page

### 8. Test Logout
1. Click "Logout" button in navigation
2. **Expected Results:**
   - Redirected to `/login`
   - Token cleared from localStorage
   - Try accessing `/dashboard` → Redirected to `/login`

### 9. Test Token Persistence
1. Login successfully
2. **Open browser DevTools:**
   - Go to "Application" tab (Chrome) or "Storage" tab (Firefox)
   - Check "Local Storage" → `http://localhost:5174`
   - Should see:
     - `token`: JWT string
     - `user`: JSON object with user data

3. Refresh the page (F5)
4. **Expected Result:** Still logged in, dashboard still accessible

### 10. Test Navigation
Click through all navigation links:
- Dashboard → Should show dashboard
- Members → Should show "Coming soon" message
- Teams → Should show "Coming soon" message
- Tasks → Should show "Coming soon" message
- Users (Admin only) → Should show "Coming soon" message

### 11. Test Responsive Design
1. Open browser DevTools
2. Toggle device toolbar (Chrome: Ctrl+Shift+M)
3. Test various screen sizes:
   - Mobile (375px)
   - Tablet (768px)
   - Desktop (1200px)

**Check:**
- Login page looks good
- Dashboard adapts to screen size
- Navigation collapses on mobile

### 12. Test Error Pages

**404 Page:**
```
http://localhost:5174/nonexistent-page
```
**Expected Result:** 404 page with "Go Back" and "Go to Dashboard" buttons

**403 Page (requires non-admin user):**
1. Login as TeamCaptain (if available)
2. Navigate to `/users`

**Expected Result:** 403 Forbidden page

## Browser Console Checks

### During Login:
1. Open DevTools Console
2. Login with valid credentials
3. Check for:
   - No console errors
   - API request to `/api/auth/login` (200 status)

### During Protected Route Access:
1. Navigate to any protected page
2. Check Network tab:
   - Request should include `Authorization: Bearer <token>` header

### After Logout:
1. Logout
2. Check Local Storage:
   - `token` should be removed
   - `user` should be removed

## API Testing with Logged-in State

### Test JWT Token Injection:
1. Login successfully
2. Open DevTools → Network tab
3. Click "Members" in navigation
4. Check the request:
   - Request Headers should include: `Authorization: Bearer eyJhbG...`

### Test Automatic Logout on 401:
This requires backend to return 401 (expired/invalid token):
1. Login successfully
2. In DevTools Console, run:
   ```javascript
   localStorage.setItem('token', 'invalid-token-xyz')
   ```
3. Refresh the page
4. Try to access any protected page
5. **Expected Result:** 
   - API returns 401
   - Automatically redirected to login
   - Token cleared from localStorage

## Checklist

- [ ] Login page loads correctly
- [ ] Form validation works (email, password)
- [ ] Failed login shows error message
- [ ] Successful login redirects to dashboard
- [ ] Dashboard displays user info correctly
- [ ] Navigation bar shows all menu items
- [ ] Logout clears state and redirects
- [ ] Token persists in localStorage
- [ ] Refresh page maintains login state
- [ ] Protected routes require authentication
- [ ] Admin can access /users route
- [ ] JWT token automatically added to API requests
- [ ] 401 response triggers automatic logout
- [ ] Role-based access control working
- [ ] Error pages (404, 403) display correctly
- [ ] Responsive design works on mobile
- [ ] No console errors during normal flow

## Troubleshooting

### Frontend Not Loading
```bash
cd /home/rohin/LearningWS/membertracker/frontend
npx vite
```

### Backend Not Responding
```bash
cd /home/rohin/LearningWS/membertracker/backend
node server.js
```

### CORS Errors
Check backend `app.js` - CORS should allow `http://localhost:5174`

### Login Failing
Check backend logs for validation errors or database connection issues

### Token Not Persisting
- Check browser localStorage (DevTools → Application → Local Storage)
- Ensure no browser extensions blocking storage
- Check for private/incognito mode

## What's Next?

Phase 7 is complete! Next steps:
- **Phase 8**: Build Member Management UI (list, create, edit, delete members with S3 uploads)
- **Phase 9**: Build Team Management UI
- **Phase 10**: Build Task Management UI

---

**Testing Complete!** 🎉

If all tests pass, Phase 7 is successfully implemented and ready for feature development.
