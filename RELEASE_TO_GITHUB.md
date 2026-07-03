# Release to GitHub Guide

Follow this guide to initialize Git, host your code on GitHub, and build/deploy automated updates to your client installations.

---

## 🔑 Prerequisites
1. **Git** installed on your system.
2. A **GitHub account**.
3. A **Personal Access Token (Classic)** with `repo` write scopes.

---

## 🛠️ Step-by-Step Setup

### Step 1: Initialize Git and Commit Codebase
Open your terminal (PowerShell or Git Bash) inside the project directory (`d:\Github\arogya`) and run:

```bash
# 1. Initialize local repository
git init

# 2. Add files (automatically respects your .gitignore parameters)
git add .

# 3. Commit initial codebase
git commit -m "feat: init pharmacy system v1.0.0 with dynamic profile settings and updater pipelines"
```

### Step 2: Link to GitHub Repository
1. Log into your GitHub account and click **New Repository**.
2. Name the repository exactly: `arogya`
3. Leave it **Public** (required for simple auto-updater configurations) and do **NOT** add a README, LICENSE, or gitignore file.
4. Click **Create repository**.
5. Connect your local codebase to the remote host:

```bash
# Link the remote repository
git remote add origin https://github.com/cyb3ritic/arogya.git

# Set main branch
git branch -M main

# Push code to GitHub
git push -u origin main
```

---

### Step 3: Generate a Personal Access Token (PAT)
To upload releases automatically from your shell, you must configure a deployment token:
1. Go to your GitHub **Settings** (click your profile photo at the top-right) -> **Developer Settings** -> **Personal Access Tokens** -> **Tokens (classic)**.
2. Click **Generate new token** -> **Generate new token (classic)**.
3. Set a name (e.g., `Arogya Release Key`).
4. Select the **`repo`** checkbox (enables write access to releases and code).
5. Click **Generate Token** at the bottom.
6. **Copy the token immediately** (it will look like `ghp_abcdef123456...`). You will not be able to view it again.

---

### Step 4: Run the Release Script
Set the token as an environment variable and run the publisher script. 

#### Using PowerShell:
```powershell
# Set token
$env:GH_TOKEN="your_copied_github_token_here"

# Build and upload release automatically
npm run release:win
```

#### Using Command Prompt (CMD):
```cmd
set GH_TOKEN=your_copied_github_token_here
npm run release:win
```

*What happens next:*
1. Runs full Vite code compilation and assets minification.
2. Packages client assets into an optimized Windows NSIS `.exe` installer.
3. Automatically contacts GitHub, creates a **Draft Release** matching the version in `package.json` (currently `1.0.0`), and uploads the setup installer `.exe` alongside the update metadata file `latest.yml`.

---

### Step 5: Publish the Release
1. Open your repository releases page: `https://github.com/cyb3ritic/arogya/releases`.
2. Find the draft release matching your version (e.g., **v1.0.0**).
3. Click **Edit draft** -> Click **Publish release**.
4. Once published, your update pipeline is live!

---

## 🚀 How to Publish Future Updates (e.g. v2.0.0)

When you make changes to the application code and are ready to push a new version:

1. **Increment the Version:** Open `package.json` and bump the version parameter:
   ```json
   "version": "2.0.0"
   ```
2. **Commit changes:**
   ```bash
   git add package.json
   git commit -m "chore: bump version to v2.0.0"
   git push origin main
   ```
3. **Run the Release Script:**
   ```powershell
   $env:GH_TOKEN="your_copied_github_token_here"
   npm run release:win
   ```
4. **Publish on GitHub:** Go to your repository releases dashboard, click **Edit Draft** on the draft version `v2.0.0`, and click **Publish**.
5. **App Auto-Update:** Running installations of `v1.0.0` will automatically detect the new `v2.0.0` release on GitHub, download it silently in the background, and prompt the user to restart and install.
