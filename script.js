
// ==========================================
// 1. HTML ELEMENT REFERENCES
// ==========================================

const fileList = document.getElementById("fileList");
const selectFolderBtn = document.getElementById("selectFolderBtn");
const searchInput = document.getElementById("searchInput");
const fileTypeFilter = document.getElementById("fileTypeFilter");
const sortBySelect = document.getElementById("sortBy");
const noResults = document.getElementById("noResults");
const errorMessage = document.getElementById("errorMessage");
const folderName = document.getElementById("folderName");

const runAuditBtn = document.getElementById("runAuditBtn");
const auditResults = document.getElementById("auditResults");


// ==========================================
// 2. PROJECT DATA
// ==========================================

let folderLoaded = false;

const scannedEntries = [];

let gitignoreContent = null;
let gitignoreReadError = false;

let readmeContent = null;
let readmeReadError = false;

let packageJsonContent = null;
let packageJsonReadError = false;


// ==========================================
// 3. SELECT PROJECT FOLDER
// ==========================================

selectFolderBtn.addEventListener("click", async () => {

    let directoryHandle;

    try {

        if (typeof window.showDirectoryPicker !== "function") {
            const error = new Error("Unsupported browser");
            error.name = "UNSUPPORTED_BROWSER";
            throw error;
        }

        directoryHandle = await window.showDirectoryPicker();

    } catch (error) {

        if (error.name === "AbortError") {
            console.log("Folder selection cancelled");
            return;
        }

        displayError(error);
        return;
    }

    // Reset previous project data
    fileList.replaceChildren();
    scannedEntries.length = 0;

    gitignoreContent = null;
    gitignoreReadError = false;

    readmeContent = null;
    readmeReadError = false;

    packageJsonContent = null;
    packageJsonReadError = false;

    noResults.hidden = true;
    errorMessage.hidden = true;

    searchInput.value = "";
    fileTypeFilter.value = "all";
    sortBySelect.value = "name-asc";

    auditResults.replaceChildren();

    folderLoaded = false;
    runAuditBtn.disabled = true;

    folderName.textContent = directoryHandle.name;

    try {

        await readDirectory(directoryHandle, fileList);

        folderLoaded = true;
        runAuditBtn.disabled = false;

        sortDirectoryTree(fileList);
        applyFilters();

    } catch (error) {

        fileList.replaceChildren();
        scannedEntries.length = 0;

        gitignoreContent = null;
        gitignoreReadError = false;

        readmeContent = null;
        readmeReadError = false;

        packageJsonContent = null;
        packageJsonReadError = false;

        folderLoaded = false;
        runAuditBtn.disabled = true;
        noResults.hidden = true;

        displayError(error);
    }
});


// ==========================================
// 4. READ FOLDERS AND FILES RECURSIVELY
// ==========================================

async function readDirectory(
    directoryHandle,
    parentElement,
    currentPath = ""
) {

    for await (const entry of directoryHandle.values()) {

        const item = document.createElement("li");
        const label = document.createElement("span");

        const entryPath = currentPath
            ? `${currentPath}/${entry.name}`
            : entry.name;

        // Store project information
        scannedEntries.push({
            name: entry.name,
            kind: entry.kind,
            path: entryPath
        });

        // Read root-level .gitignore
        if (
            entry.kind === "file" &&
            entryPath.toLowerCase() === ".gitignore"
        ) {

            try {
                const file = await entry.getFile();
                gitignoreContent = await file.text();

            } catch (error) {
                gitignoreReadError = true;
                console.warn("Could not read .gitignore:", error);
            }
        }

        // Read root-level README.md
        if (
            entry.kind === "file" &&
            entryPath.toLowerCase() === "readme.md"
        ) {

            try {
                const file = await entry.getFile();
                readmeContent = await file.text();

            } catch (error) {
                readmeReadError = true;
                console.warn("Could not read README.md:", error);
            }
        }

        // Read root-level package.json
        if (
            entry.kind === "file" &&
            entryPath.toLowerCase() === "package.json"
        ) {

            try {
                const file = await entry.getFile();
                packageJsonContent = await file.text();

            } catch (error) {
                packageJsonReadError = true;
                console.warn("Could not read package.json:", error);
            }
        }

        label.dataset.name = entry.name;
        label.dataset.kind = entry.kind;

        item.appendChild(label);
        parentElement.appendChild(item);

        if (entry.kind === "directory") {

            label.textContent = "▶ " + entry.name;
            label.classList.add("folder-label");

            const nestedList = document.createElement("ul");
            nestedList.hidden = true;

            item.appendChild(nestedList);

            // Expand and collapse folders
            label.addEventListener("click", () => {

                nestedList.hidden = !nestedList.hidden;

                label.textContent =
                    (nestedList.hidden ? "▶ " : "▼ ") +
                    entry.name;
            });

            await readDirectory(
                entry,
                nestedList,
                entryPath
            );

        } else {

            label.textContent = entry.name;
        }
    }
}


// ==========================================
// 5. SORT FOLDERS AND FILES
// ==========================================

function sortDirectoryTree(list) {

    const items = Array.from(list.children);
    const sortOption = sortBySelect.value;

    items.sort((itemA, itemB) => {

        const labelA = itemA.querySelector(":scope > span");
        const labelB = itemB.querySelector(":scope > span");

        const nameA = labelA.dataset.name;
        const nameB = labelB.dataset.name;

        const kindA = labelA.dataset.kind;
        const kindB = labelB.dataset.kind;

        if (sortOption === "folders-first") {

            const aIsFolder = kindA === "directory";
            const bIsFolder = kindB === "directory";

            if (aIsFolder !== bIsFolder) {
                return aIsFolder ? -1 : 1;
            }
        }

        const comparison = nameA.localeCompare(
            nameB,
            undefined,
            { sensitivity: "base", numeric: true }
        );

        if (sortOption === "name-desc") {
            return -comparison;
        }

        return comparison;
    });

    items.forEach(item => list.appendChild(item));

    for (const item of items) {

        const nestedList = item.querySelector(":scope > ul");

        if (nestedList) {
            sortDirectoryTree(nestedList);
        }
    }
}

sortBySelect.addEventListener("change", () => {

    if (!folderLoaded) return;

    sortDirectoryTree(fileList);
    applyFilters();
});


// ==========================================
// 6. ERROR HANDLING
// ==========================================

function displayError(error) {

    let message;

    switch (error.name) {

        case "UNSUPPORTED_BROWSER":
            message = "Your browser does not support folder selection.";
            break;

        case "NotAllowedError":
            message = "Access denied. Please select the folder again and allow access.";
            break;

        case "NotFoundError":
            message = "The selected folder or an item inside it could not be found.";
            break;

        case "NotReadableError":
            message = "The selected folder could not be read. Check its availability and try again.";
            break;

        case "SecurityError":
            message = "Folder access is unavailable. Try using localhost or HTTPS.";
            break;

        default:
            message = "Something went wrong while reading the folder. Please try again.";
    }

    errorMessage.textContent = message;
    errorMessage.hidden = false;

    console.error("RepoReady error:", error);
}


// ==========================================
// 7. SEARCH AND EXTENSION FILTERING
// ==========================================

searchInput.addEventListener("input", applyFilters);
fileTypeFilter.addEventListener("change", applyFilters);

function applyFilters() {

    if (!folderLoaded) {
        noResults.hidden = true;
        return;
    }

    const query = searchInput.value.toLowerCase().trim();
    const extension = fileTypeFilter.value;

    const hasResults = filterDirectoryList(
        fileList,
        query,
        extension
    );

    noResults.hidden = hasResults;
}

function filterDirectoryList(list, query, extension) {

    let hasVisibleMatch = false;

    for (const item of list.children) {

        const label = item.querySelector(":scope > span");
        const nestedList = item.querySelector(":scope > ul");

        const name = label.dataset.name.toLowerCase();
        const kind = label.dataset.kind;

        const nameMatches = name.includes(query);

        let childMatches = false;

        if (nestedList) {
            childMatches = filterDirectoryList(
                nestedList,
                query,
                extension
            );
        }

        let isVisible;

        if (kind === "directory") {

            isVisible =
                childMatches ||
                (nameMatches && extension === "all");

            if (nestedList) {

                if (query === "" && extension === "all") {
                    nestedList.hidden = true;
                } else {
                    nestedList.hidden = !childMatches;
                }

                label.textContent =
                    (nestedList.hidden ? "▶ " : "▼ ") +
                    label.dataset.name;
            }

        } else {

            const extensionMatches =
                extension === "all" || name.endsWith(extension);

            isVisible = nameMatches && extensionMatches;
        }

        item.hidden = !isVisible;

        if (isVisible) {
            hasVisibleMatch = true;
        }
    }

    return hasVisibleMatch;
}


// ==========================================
// 8. PROJECT AUDIT
// ==========================================

runAuditBtn.addEventListener("click", runProjectAudit);

function runProjectAudit() {

    auditResults.replaceChildren();

    const warnings = [];
    const recommendations = [];
    const passedChecks = [];

    // 1. README validation
    const readmeExists = scannedEntries.some(entry =>
        entry.kind === "file" &&
        entry.path.toLowerCase() === "readme.md"
    );

    if (!readmeExists) {

        recommendations.push(
            "README.md is missing from project root."
        );

    } else if (readmeReadError || readmeContent === null) {

        warnings.push(
            "README.md exists but its contents could not be read."
        );

    } else if (readmeContent.trim().length === 0) {

        recommendations.push(
            "README.md exists but is empty. Add meaningful project documentation."
        );

    } else {

        passedChecks.push(
            "README.md exists at project root and contains text."
        );
    }

    // 2. Detect JavaScript / TypeScript projects
    const jsExtensions = [
        ".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx"
    ];

    const isJavaScriptProject = scannedEntries.some(entry => {

        const name = entry.name.toLowerCase();

        return (
            entry.kind === "file" &&
            jsExtensions.some(extension => name.endsWith(extension))
        );
    });

    // 3. Check package.json existence and JSON validity
    const packageJsonExists = scannedEntries.some(entry =>
        entry.kind === "file" &&
        entry.path.toLowerCase() === "package.json"
    );

    if (isJavaScriptProject) {

        if (!packageJsonExists) {

            recommendations.push(
                "JavaScript/TypeScript files detected, but package.json is missing from project root. Check whether this project needs npm project metadata."
            );

        } else if (packageJsonReadError || packageJsonContent === null) {

            warnings.push(
                "package.json exists but its contents could not be read."
            );

        } else {

            try {

                const parsedPackageJson = JSON.parse(packageJsonContent);

                const isJsonObject =
                    parsedPackageJson !== null &&
                    typeof parsedPackageJson === "object" &&
                    !Array.isArray(parsedPackageJson);

                if (isJsonObject) {

                    passedChecks.push(
                        "package.json exists and contains valid JSON."
                    );

                } else {

                    recommendations.push(
                        "package.json must contain a JSON object."
                    );
                }

            } catch (error) {

                recommendations.push(
                    "package.json contains invalid JSON. Check its syntax."
                );
            }
        }
    }

    // 4. Check .gitignore existence
    const gitignoreExists = scannedEntries.some(entry =>
        entry.kind === "file" &&
        entry.path.toLowerCase() === ".gitignore"
    );

    if (gitignoreExists) {

        passedChecks.push(
            ".gitignore found at project root."
        );

    } else {

        recommendations.push(
            ".gitignore is missing from project root."
        );
    }

    // 5. Check .gitignore exclusion rules
    if (!gitignoreExists) {

        recommendations.push(
            "Cannot check exclusion rules because .gitignore is missing."
        );

    } else if (gitignoreReadError || gitignoreContent === null) {

        warnings.push(
            "Could not read .gitignore contents."
        );

    } else {

        const ignoreRules = gitignoreContent
            .split(/\r?\n/)
            .map(line => line.trim())
            .filter(line =>
                line !== "" &&
                !line.startsWith("#") &&
                !line.startsWith("!")
            );

        const envPatterns = [
            ".env", ".env.*", ".env*",
            "**/.env", "**/.env.*", "**/.env*"
        ];

        const hasEnvRule = ignoreRules.some(rule =>
            envPatterns.includes(rule)
        );

        if (hasEnvRule) {
            passedChecks.push(
                ".gitignore contains a recognized .env exclusion rule."
            );
        } else {
            recommendations.push(
                ".gitignore does not contain a recognized .env exclusion rule."
            );
        }

        const nodeModulesPatterns = [
            "node_modules",
            "node_modules/",
            "/node_modules/",
            "**/node_modules",
            "**/node_modules/"
        ];

        const hasNodeModulesRule = ignoreRules.some(rule =>
            nodeModulesPatterns.includes(rule)
        );

        if (hasNodeModulesRule) {
            passedChecks.push(
                ".gitignore contains a recognized node_modules exclusion rule."
            );
        } else {
            recommendations.push(
                ".gitignore does not contain a recognized node_modules exclusion rule."
            );
        }
    }

    // 6. Detect environment files
    const environmentFiles = scannedEntries.filter(entry => {

        const name = entry.name.toLowerCase();

        return (
            entry.kind === "file" &&
            (name === ".env" || name.startsWith(".env."))
        );
    });

    const templateFiles = environmentFiles.filter(entry => {

        const name = entry.name.toLowerCase();

        return [
            ".example", ".sample", ".template", ".dist"
        ].some(suffix => name.endsWith(suffix));
    });

    const potentialSensitiveFiles = environmentFiles.filter(entry =>
        !templateFiles.includes(entry)
    );

    if (potentialSensitiveFiles.length > 0) {

        potentialSensitiveFiles.forEach(entry => {
            warnings.push(
                `Potential environment file found: ${entry.path}`
            );
        });

    } else {

        passedChecks.push(
            "No potential sensitive environment files detected by filename."
        );
    }

    templateFiles.forEach(entry => {
        recommendations.push(
            `Review environment template: ${entry.path}`
        );
    });

    // 7. Detect generated and dependency folders
    const generatedFolderNames = [
        "node_modules", ".venv", "__pycache__", "dist", "build"
    ];

    const generatedFolders = scannedEntries.filter(entry =>
        entry.kind === "directory" &&
        generatedFolderNames.includes(entry.name.toLowerCase())
    );

    if (generatedFolders.length > 0) {

        generatedFolders.forEach(entry => {
            warnings.push(
                `Review generated or dependency folder: ${entry.path}`
            );
        });

    } else {

        passedChecks.push(
            "No common generated or dependency folders detected."
        );
    }

    // 8. Create report sections
    function createReportSection(title, items, emptyMessage) {

        const section = document.createElement("section");

        const heading = document.createElement("h3");
        heading.textContent = title;

        section.appendChild(heading);

        if (items.length === 0) {

            const message = document.createElement("p");
            message.textContent = emptyMessage;

            section.appendChild(message);

        } else {

            const list = document.createElement("ul");

            items.forEach(item => {

                const listItem = document.createElement("li");
                listItem.textContent = item;

                list.appendChild(listItem);
            });

            section.appendChild(list);
        }

        auditResults.appendChild(section);
    }

    // Display report
    createReportSection(
        "Warnings",
        warnings,
        "No warnings detected."
    );

    createReportSection(
        "Recommendations",
        recommendations,
        "No recommendations at this time."
    );

    createReportSection(
        "Passed Checks",
        passedChecks,
        "No checks have passed."
    );

    // 9. Audit limitations
    const note = document.createElement("small");

    note.textContent =
        "package.json validation checks JSON syntax and object structure, not dependency accuracy or configuration quality. Other checks use filenames and folder names and do not verify Git tracking status.";

    auditResults.appendChild(note);
}
