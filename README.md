# My Todo – Personal To-Do List Web Application

A clean, modern, and responsive personal to-do list web application built with **HTML5**, **CSS3**, **Vanilla JavaScript**, and **Browser LocalStorage**.

## Project Structure

```text
├── index.html   # Application markup and dialogs
├── style.css    # Responsive styles, Light & Dark theme tokens
├── script.js    # State management, LocalStorage, Calendar, Backup/Restore, Navigation
└── README.md    # Documentation & Netlify deployment guide
```

## Features

- **First-Time Welcome & Returning User Flow**: Prompts for your name on first visit and greets you by name on the Home Dashboard on subsequent visits (editable anytime in Settings).
- **Home Dashboard**: Personalized greeting, current date, live task statistics (Total, Completed, Pending, Today's Progress %), visual progress bar, Today's Tasks preview, and Quick Add Task.
- **My Tasks**: Create, edit, delete, complete, and restore tasks; search by title; filter by status and priority (High, Medium, Low); sort by due date or creation date.
- **Calendar**: Monthly calendar with previous/next month and Today navigation, task indicators on dates, per-date task list, and direct task creation for any selected date.
- **Completed Tasks**: View completed tasks with completion dates, restore tasks back to Pending, or delete them.
- **Theme Management**: Supports **System Default** (automatically adapts to device `prefers-color-scheme`), **Light Mode**, and **Dark Mode**.
- **JSON Backup & Restore**: Export all tasks, profile name, and theme preference as `my-todo-backup.json` and restore from a validated JSON backup.
- **Back Navigation & Exit Confirmation**: Navigating back from My Tasks, Calendar, Completed, or Settings returns to Home; pressing Back on Home opens a custom `"Exit Application?"` confirmation dialog.

## Data Persistence & Privacy

All data (`mytodo_user_name`, `mytodo_tasks`, `mytodo_theme`) is stored locally in your browser's `LocalStorage`:
- Tasks and preferences persist across page reloads and browser restarts on the same browser and device.
- **Important**: `LocalStorage` is local to a single browser and device — it **does not synchronize data between different devices or browsers**. Use **Settings → Export Backup** to transfer your data manually.

## Netlify Deployment

No build step or dependencies are required.

### Option 1: Netlify Drop (Drag & Drop)
1. Open [Netlify Drop](https://app.netlify.com/drop).
2. Drag and drop the project folder containing `index.html`, `style.css`, and `script.js`.
3. Netlify will publish the site immediately on an HTTPS URL.

### Option 2: Git Integration
1. Push this folder to a GitHub, GitLab, or Bitbucket repository with `index.html` at the repository root.
2. In Netlify, click **Add new site → Import an existing project**.
3. Leave **Build command** empty and set **Publish directory** to `.` (root).
4. Click **Deploy site**.
