# UMD Undergraduate Quantum Association (UQA)

The official website for the Undergraduate Quantum Association (UQA) at the University of Maryland, College Park.

This platform serves as the digital hub for quantum computing and quantum science undergraduates, providing event schedules, workshop recordings, speaker announcements, and community resources.

---

## Overview

- **Schedule & Events**: Showcases upcoming quantum career fairs, speaker panels, and workshops, with live Google Calendar synchronization and flyer galleries.
- **Resources**: Houses technical video workshops, challenge walkthroughs, and educational materials.
- **Community & Contact**: Connects students with club officers, meeting locations (Physics Toll Building), and the Discord community.
- **Officer CMS**: Allows authorized club administrators to add events, upload promotional flyers, and manage resources directly from the browser.

---

## Architecture

- **Frontend**: React 18 and Supabase bundled with esbuild, with Tailwind CSS compiled ahead of time. GitHub Pages serves the static files from the repository root.
- **Navigation**: Client-side hash routing (`#home`, `#about`, `#schedule`, `#resources`, `#contact`, `#study`, `#admin`) with synchronous state transitions.
- **Backend & Storage**: Supabase PostgreSQL for structured event and video records, and Supabase Storage for poster images.
- **Authentication**: Google Identity Services (GIS) for role-based officer access control.

## Project Structure

| Path | Contents |
| --- | --- |
| `index.html` | GitHub Pages entry point |
| `src/main.js` | Browser bundle entry point and script loading order |
| `src/App.js` | Application shell and router |
| `src/pages/` | Page components, including the signed-in Study page |
| `src/components/` | Shared UI components |
| `src/services/` | Google sign-in and Supabase integration |
| `assets/` | Images, site icons, and fonts |
| `assets/build/` | Generated JavaScript and CSS served by GitHub Pages |
| `database/` | Supabase SQL schema |

---

## Running Locally

To preview the checked-in build, start an HTTP server in the project root:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000` in your web browser.

After editing source or Tailwind classes, rebuild the public assets with Node.js 22 or later:

```bash
npm ci
npm run build
```

Include the updated files in `assets/build/` with your source changes so GitHub Pages serves the new build.

---

## Contributing

1. **Clone the Repository**:
   ```bash
   git clone https://github.com/umd-uqa/umd-uqa.github.io.git
   cd umd-uqa.github.io
   ```

2. **Create a Feature Branch**:
   ```bash
   git checkout -b feature/your-feature-name
   ```

3. **Development Guidelines**:
   - Register browser components in `src/main.js` and rebuild before committing.
   - Ensure responsive design across desktop and mobile viewports using Tailwind CSS.

4. **Testing**:
   - Run a local HTTP server and verify changes across desktop and mobile browsers.

5. **Submit a Pull Request**:
   - Push your branch to GitHub and open a Pull Request describing your changes.

---

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
