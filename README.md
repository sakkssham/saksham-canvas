# Saksham Canvas - Air Drawing Web Application

Draw in the air using your webcam, completely client-side in the browser. No installation or complex setups required.

You can visit the web link on any computer, tablet, or smartphone with a webcam and draw instantly.

## 🚀 Live Demo & Sharing
You can publish this project to **GitHub Pages** for free! 

Once deployed, anyone can access it using your custom link:
`https://<your-github-username>.github.io/ai-paint-web/`

---

## 🎨 Features & Gestures

- **Move Cursor**: Raise your index finger up. The cursor follows your finger position.
- **Draw (Pen Down)**: Pinch your thumb and index finger together.
- **Set Brush Size**: Release pinch, then spread your index and middle fingers. The size changes dynamically.
- **Hover Activation**: Hover your pointer finger over a color button, slider, toggle, or action button for **0.8 seconds** to select it without clicking.
- **Webcam Toggle**: Turn the webcam overlay off to paint on a solid white canvas instead of your video feed.
- **Keyboard Shortcuts**:
  - `S` - Save painting as a PNG image.
  - `C` - Clear the canvas.

---

## 💻 How to Run Locally

Browsers block camera access (`getUserMedia`) on standard `file://` URLs for security reasons. To test your code locally, you must serve it over HTTP.

### Method 1: Using Python (Simplest)
1. Open PowerShell or Terminal in the project directory.
2. Run the command:
   ```bash
   python -m http.server 8000
   ```
3. Open your browser and navigate to: `http://localhost:8000`

### Method 2: VS Code Live Server
If you use VS Code, right-click `index.html` and select **"Open with Live Server"**.

---

## 🌐 How to Publish to GitHub Pages

Follow these 3 simple steps to host it for free:

### Step 1: Create a GitHub Repository
1. Go to your GitHub account and create a new **public** repository named `ai-paint-web`.
2. Do not check "Add a README" or ".gitignore" (we already have them).

### Step 2: Push the Files to GitHub
Open your terminal in the project directory and run:

```bash
git init
git add .
git commit -m "Initial commit of Saksham Canvas Web App"
git branch -M main
git remote add origin https://github.com/<your-github-username>/ai-paint-web.git
git push -u origin main
```
*(Replace `<your-github-username>` with your actual GitHub username).*

### Step 3: Enable GitHub Pages
1. Go to your repository on github.com.
2. Click **Settings** (gear icon) on the top bar.
3. In the left sidebar under "Code and automation", click **Pages**.
4. Under "Build and deployment", set the source to **Deploy from a branch**.
5. Set the branch to `main` and the folder to `/ (root)`.
6. Click **Save**.

Within 1-2 minutes, your website will be live at:
`https://<your-github-username>.github.io/ai-paint-web/`
