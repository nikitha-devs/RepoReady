
# RepoReady

RepoReady is a browser-based tool that helps developers review their project structure and identify common issues before sharing their code with recruiters, clients, or other developers.

## Features

- Select a local project folder
- Recursively scan files and folders
- View project structure in a tree format
- Search files by name
- Filter files by extension
- Sort files by name
- Audit project structure and common repository issues
- Identify potential environment files
- Detect generated and dependency folders
- Check important project files such as README.md, package.json, and .gitignore
- Display warnings, recommendations, and passed checks

## Audit Checks

RepoReady currently checks:

- Whether a root README.md exists and contains text
- Whether a root package.json exists and contains valid JSON
- Whether a root .gitignore exists
- Whether .gitignore contains recognized environment-file exclusion rules
- Whether .gitignore contains a recognized node_modules exclusion rule
- Potential environment files within the project
- Common generated or dependency folders
- Environment template files that may need review

## Technologies Used

- HTML
- CSS
- JavaScript
- Browser File System Access API

## How to Run

1. Clone or download this repository.
2. Open the project folder in Visual Studio Code.
3. Open `index.html` using Live Server.
4. Click **Select Project Folder**.
5. Select the local project you want to review.
6. Explore the project structure using search, filters, and sorting.
7. Click **Run Project Audit** to view the results.

## Browser Compatibility

RepoReady uses the File System Access API to access selected local directories.

Use a supported Chromium-based browser such as Google Chrome, Microsoft Edge, or Brave.

The application should be opened through localhost or a supported secure context.

## Privacy

RepoReady works with the local folder selected by the user through the browser's directory-access permission.

The application does not intentionally upload project files to a server.

## Limitations

- Audit checks are based on filenames, folder names, and basic file-content validation.
- package.json validation checks JSON syntax and object structure, not dependency accuracy or configuration quality.
- .gitignore checks use recognized patterns and do not implement the complete Git ignore specification.
- Detected files and folders are not verified against Git tracking status.
- Audit results are recommendations for manual review, not a guarantee that a repository is secure or production-ready.

## Project Status

RepoReady is a personal portfolio project developed as a practical JavaScript application.
