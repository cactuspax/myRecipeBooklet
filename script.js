/*
Name: Paxton Robertson
Desc: Recipe Vault on a single-page app.

Brief Overview (subject to small shifting):
Dynamic Page Render Section - Lines 17-47
Storage Helper Section - Lines 49-116
Unit Conversion Section - Lines 120-185
Formatting Section - Lines 186-275
Flash Message Section - Lines 278-294
Home Page Section - Lines 297-308
Pantry Page Section - Lines 311-687
Recipe Page Section - Lines 690-1194
Added View Setup Section - Lines 1197-1231
*/

// ************************ Render Different View Section ******************
const main = document.querySelector("main");

const views = {
    Home: ``,   // empty on purpose: showHomeWelcome() adds the welcome message See Ln 293
    Recipes: `<h1>Recipes</h1>`, // See Recipe Page Section Ln 684
    Pantry: `<h1>Pantry</h1>` // See Pantry Section Ln 305
};

// Sets Default Page
let currentView = "Home";

/* Because this is a Single Page Application, this function will render the content dynamically depending 
on which nav button is chosen. See comments on views Object above for starting line for each dynamically
rendered page */
function render() {
    main.innerHTML = views[currentView];
}
render();

// event listeners for navigation buttons
document.querySelector("nav").addEventListener("click", (event) => {
    const button = event.target.closest("[data-view]");
    if (!button) return;

    // sets page view to the name of nav button clicked. Then calls render function to dynamically change content.
    currentView = button.dataset.view;
    render();
});

//*************************End Dynamic Render Section******************************

// ************************ Storage Helpers Section ************************

// function loads the Stringify'd List and parses it so we can manipulate the list with Javascript. 
// it also has error handling in case there's an issue parsing the data. 
function loadList(storageKey) {
    const savedText = localStorage.getItem(storageKey);

    // Nothing has been saved yet, so start with an empty list
    if (savedText === null) {
        return [];
    }

    // try/catch keeps the app from crashing if the saved text is not valid JSON
    try {
        const savedData = JSON.parse(savedText);
        if (Array.isArray(savedData)) {
            return savedData;
        }
        return [];
    } catch (error) {
        console.log(`Could not read "${storageKey}" from localStorage, starting with an empty list.`);
        return [];
    }
}

// Saves List to Local Storage
function saveList(storageKey, list) {
    localStorage.setItem(storageKey, JSON.stringify(list));
}

// Small helpers so the rest of the code reads nicely
function getPantryIngredients() {
    return loadList("ingredients");
}

function savePantryIngredients(ingredients) {
    saveList("ingredients", ingredients);
}

function getRecipes() {
    return loadList("recipes");
}

function saveRecipes(recipes) {
    saveList("recipes", recipes);
}

// Finds one pantry ingredient by its id + gives back undefined if not found
function findPantryIngredient(ingredientId) {
    const ingredients = getPantryIngredients();
    return ingredients.find((ingredient) => ingredient.id === ingredientId);
}

// Finds one recipe by its id (gives back undefined if not found)
function findRecipe(recipeId) {
    const recipes = getRecipes();
    return recipes.find((recipe) => recipe.id === recipeId);
}

// Makes a unique id for every new ingredient and recipe
function makeId() {
    if (window.crypto && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    // Backup plan for older browsers: the current time plus a random number
    return Date.now().toString() + "-" + Math.random().toString().slice(2);
}
// ************************ End Storage Helpers Section ********************


// ************************ Unit Conversion Section ************************
// Every unit the recipe form can use
// Units are static but it could be interesting to allow for custom units if I 
// developed this further in the future
const RECIPE_UNITS = ["unit", "tsp", "tbsp", "cup", "ml", "g", "oz"];
// Units a "measured" pantry ingredient can be stored in ("unit" is only for discrete)
const MEASURED_UNITS = ["tsp", "tbsp", "cup", "ml", "g", "oz"];

// ***** Unit Conversion Subsection *****
// How many teaspoons are in 1 of each VOLUME unit
const TSP_PER_UNIT = {
    tsp: 1,
    tbsp: 3,        // 1 tablespoon = 3 teaspoons
    cup: 48,        // 1 cup = 16 tablespoons = 48 teaspoons
    ml: 0.202884    // 1 teaspoon is about 4.93 ml, so 1 ml is about 0.2 teaspoons
};

// How many grams are in 1 of each WEIGHT unit
const GRAMS_PER_UNIT = {
    g: 1,
    oz: 28.3495     // 1 ounce is about 28.35 grams
};

// Converts an amount from one unit to another.
// Example: convertUnit(2, "tbsp", "tsp") gives back 6
// Gives back null when the units can't be converted (like cups to grams).
function convertUnit(amount, fromUnit, toUnit) {
    // Same unit: nothing to convert
    if (fromUnit === toUnit) {
        return amount;
    }

    // Both are volume units: change to teaspoons first, then to the new unit
    if (TSP_PER_UNIT[fromUnit] !== undefined && TSP_PER_UNIT[toUnit] !== undefined) {
        const amountInTsp = amount * TSP_PER_UNIT[fromUnit];
        return amountInTsp / TSP_PER_UNIT[toUnit];
    }

    // Both are weight units: change to grams first, then to the new unit
    if (GRAMS_PER_UNIT[fromUnit] !== undefined && GRAMS_PER_UNIT[toUnit] !== undefined) {
        const amountInGrams = amount * GRAMS_PER_UNIT[fromUnit];
        return amountInGrams / GRAMS_PER_UNIT[toUnit];
    }

    // Anything else (volume to weight, or "unit" to a measurement) can't be converted
    return null;
}

// When you click into a number box, highlight what is already in it.
// That way typing REPLACES the default (like 1) instead of adding to it (1 + 10 = "110").
function selectTextOnFocus(input) {
    input.addEventListener("focus", () => {
        input.select();
    });
}

// Builds the <option> tags for a unit dropdown from a list of unit names
function makeUnitOptions(unitList) {
    let optionsHtml = "";
    for (const unit of unitList) {
        optionsHtml += `<option value="${unit}">${unit}</option>`;
    }
    return optionsHtml;
}
// ************************ End Unit Conversion Section ********************


// ************************ Formatting Section *****************************
// Fractions we want to show instead of decimals (0.25 shows as 1/4)
const NICE_FRACTIONS = [
    { value: 1 / 8, text: "1/8" },
    { value: 1 / 4, text: "1/4" },
    { value: 1 / 3, text: "1/3" },
    { value: 1 / 2, text: "1/2" },
    { value: 2 / 3, text: "2/3" },
    { value: 3 / 4, text: "3/4" }
];

// Turns a number into nice text: 2 -> "2", 0.25 -> "1/4", 1.5 -> "1 1/2", 0.37 -> "0.37"
function formatQuantity(number) {
    // Bad or negative numbers just show as 0 so the page never says "NaN"
    if (typeof number !== "number" || isNaN(number) || number <= 0) {
        return "0";
    }

    const wholePart = Math.floor(number);       // 1.5 -> 1
    const decimalPart = number - wholePart;     // 1.5 -> 0.5

    // Very close to a whole number
    if (decimalPart < 0.01) {
        return String(wholePart);
    }
    if (decimalPart > 0.99) {
        return String(wholePart + 1);
    }

    // Check if the decimal is close to one of our nice fractions
    for (const fraction of NICE_FRACTIONS) {
        if (Math.abs(decimalPart - fraction.value) < 0.02) {
            if (wholePart === 0) {
                return fraction.text;
            }
            return `${wholePart} ${fraction.text}`;
        }
    }

    // Not close to a nice fraction, so show at most 2 decimal places
    return String(Math.round(number * 100) / 100);
}

// Adds an "s" when there is more than one (or zero): 1 ingredient, 2 ingredients
function pluralize(count, word) {
    if (count === 1) {
        return word;
    }
    return word + "s";
}

// Only "unit" and "cup" get an "s". Short forms like tsp, g, oz stay the same.
// Fractions like 1/2 also stay singular ("1/2 cup", not "1/2 cups").
function unitLabel(quantity, unit) {
    if (unit === "unit" || unit === "cup") {
        if (quantity > 1 || quantity === 0) {
            return unit + "s";
        }
        return unit;
    }
    return unit;
}

// Puts the number and the unit together: "1 1/2 cups", "3 units", "200 g"
function formatAmount(quantity, unit) {
    return `${formatQuantity(quantity)} ${unitLabel(quantity, unit)}`;
}

// Rounds away tiny math leftovers (like 0.30000000000000004) to 3 decimal places
function cleanNumber(number) {
    return Math.round(number * 1000) / 1000;
}

// Low stock: less than 3 for discrete items, less than 1 for measured items
function isLowStock(ingredient) {
    if (ingredient.type === "discrete") {
        return ingredient.quantity < 3;
    }
    return ingredient.quantity < 1;
}

// Makes user-typed text safe to put inside HTML (so a name like "<b>" shows as text)
function escapeHtml(text) {
    return String(text)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
}
// ************************ End Formatting Section *************************


// ************************ Flash Message Section **************************
// Shows a message in the top-right corner that fades away after 3 seconds.
// kind is "success" (green) or "error" (red).
let flashTimer = null;

function showFlash(message, kind) {
    const flashBox = document.querySelector("#flash");
    flashBox.textContent = message;
    flashBox.className = `flash ${kind} show`;

    // If a message is already showing, restart its timer
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => {
        flashBox.classList.remove("show");
    }, 3000);
}
// ************************ End Flash Message Section **********************


// ************************ Home Page Section ******************************
// Adds the welcome message to the top of the Home page
function showHomeWelcome() {
    const welcome = document.createElement("section");
    welcome.className = "card welcome";
    welcome.innerHTML = `
        <h2>Welcome to your kitchen!</h2>
        <p>Manage your pantry and recipes. Once your recipe is entered, in the recipe view page click 'Cook' to automatically subtract the ingredients for the recipe from your pantry.</p>
    `;
    main.prepend(welcome);
}
// ************************ End Home Page Section **************************


// ************************ Pantry Page Section ****************************
// null means the form is adding a NEW ingredient.
// An id means the form is topping up that existing ingredient.
let pantryFormIngredientId = null;

// Builds the whole Pantry page (list on one side, form on the other)
function renderPantryPage() {
    const page = document.createElement("div");
    page.id = "pantryPage";
    page.className = "two-column";
    page.innerHTML = `
        <section class="card">
            <h2>Your Ingredients</h2>
            <input type="text" id="pantryFilter" placeholder="Search ingredients by name...">
            <p class="tip">Sorted by quantity, lowest first. Low stock items are shown in red.</p>
            <ul id="pantryList" class="item-list"></ul>
        </section>
        <section class="card" id="pantryFormCard"></section>
    `;
    main.appendChild(page);

    renderPantryList();
    renderPantryForm();

    // Re-draw the list every time the user types in the search box
    document.querySelector("#pantryFilter").addEventListener("input", renderPantryList);
}

// Draws the list of pantry ingredients (filtered by the search box and sorted)
function renderPantryList() {
    const listElement = document.querySelector("#pantryList");
    const searchText = document.querySelector("#pantryFilter").value.trim().toLowerCase();

    // 1. Keep only the ingredients whose name contains the search text (case-insensitive)
    let ingredients = getPantryIngredients();
    ingredients = ingredients.filter((ingredient) => ingredient.name.toLowerCase().includes(searchText));

    // 2. Sort from the lowest quantity to the highest
    ingredients.sort((a, b) => a.quantity - b.quantity);

    if (ingredients.length === 0) {
        listElement.innerHTML = `<li class="empty">No ingredients found. Add one with the form.</li>`;
        return;
    }

    // 3. Build one <li> for each ingredient
    let listHtml = "";
    for (const ingredient of ingredients) {
        let lowStockClass = "";
        if (isLowStock(ingredient)) {
            lowStockClass = "low-stock";
        }

        listHtml += `
            <li class="item ${lowStockClass}">
                <div>
                    <span class="item-name">${escapeHtml(ingredient.name)}</span>
                    <span class="tag">${ingredient.type}</span>
                    <div class="item-qty">${formatAmount(ingredient.quantity, ingredient.unit)}</div>
                </div>
                <div class="item-actions">
                    <button type="button" class="secondary" data-topup-id="${ingredient.id}">Top Up</button>
                    <button type="button" class="danger" data-delete-ingredient-id="${ingredient.id}">Delete</button>
                </div>
            </li>
        `;
    }
    listElement.innerHTML = listHtml;

    // 4. Hook up the Top Up buttons
    listElement.querySelectorAll("[data-topup-id]").forEach((button) => {
        button.addEventListener("click", () => {
            pantryFormIngredientId = button.dataset.topupId;
            renderPantryForm();
        });
    });

    // 5. Hook up the Delete buttons
    listElement.querySelectorAll("[data-delete-ingredient-id]").forEach((button) => {
        button.addEventListener("click", () => {
            deletePantryIngredient(button.dataset.deleteIngredientId);
        });
    });
}

// Removes an ingredient from the pantry (after asking the user to confirm)
function deletePantryIngredient(ingredientId) {
    const ingredient = findPantryIngredient(ingredientId);
    if (!ingredient) {
        return;
    }

    // Count how many recipes use this ingredient so we can warn the user
    const recipesUsingIt = getRecipes().filter((recipe) =>
        recipe.ingredients.some((entry) => entry.ingredientId === ingredientId)
    );

    let question = `Delete ${ingredient.name} from your pantry?`;
    if (recipesUsingIt.length > 0) {
        question += `\n\nIt is used in ${recipesUsingIt.length} ${pluralize(recipesUsingIt.length, "recipe")}. Those recipes will show it as missing.`;
    }
    if (!confirm(question)) {
        return;
    }

    // Keep every ingredient EXCEPT the one being deleted
    const remaining = getPantryIngredients().filter((item) => item.id !== ingredientId);
    savePantryIngredients(remaining);

    // If we were topping up the deleted ingredient, switch the form back to "Add"
    if (pantryFormIngredientId === ingredientId) {
        pantryFormIngredientId = null;
        renderPantryForm();
    }
    renderPantryList();
    showFlash(`${ingredient.name} deleted.`, "success");
}

// Draws the Add Ingredient form, or the "Top Up: [name]" form for an existing one
function renderPantryForm() {
    const formCard = document.querySelector("#pantryFormCard");
    const existing = findPantryIngredient(pantryFormIngredientId);

    let title = "Add Ingredient";
    let nameValue = "";
    let lockedAttribute = "";          // used to lock type/unit when topping up
    let countLabel = "How many do you have?";
    let packageLabel = "Package quantity";
    let submitText = "Add to Pantry";
    let cancelButton = "";

    if (existing) {
        title = `Top Up: ${escapeHtml(existing.name)}`;
        nameValue = escapeHtml(existing.name);
        lockedAttribute = "disabled";
        countLabel = "How many are you adding?";
        packageLabel = "Package quantity to add";
        submitText = "Top Up";
        cancelButton = `<button type="button" class="secondary" id="cancelTopUp">Cancel</button>`;
    }

    formCard.innerHTML = `
        <h2>${title}</h2>
        ${existing ? `<p class="tip">You currently have ${formatAmount(existing.quantity, existing.unit)}. The amount below will be added to it.</p>` : ""}
        <!-- novalidate: step="0.5" makes the arrows move by 0.5, but the browser would then
             block values like 0.25. handlePantrySubmit() checks the form instead. -->
        <form id="pantryForm" novalidate>
            <div class="field">
                <label for="ingName">Name</label>
                <input type="text" id="ingName" value="${nameValue}" placeholder="e.g. Flour" required>
            </div>

            <div class="field">
                <label for="ingType">Type</label>
                <select id="ingType" ${lockedAttribute}>
                    <option value="measured">Measured (e.g. flour, milk)</option>
                    <option value="discrete">Discrete (e.g. eggs, lemons)</option>
                </select>
                <small class="tip">Discrete items are counted one by one. Measured items use cups, grams, etc.</small>
            </div>

            <!-- Only shown for DISCRETE ingredients -->
            <fieldset id="discreteSection">
                <div class="field">
                    <label for="ingCount">${countLabel}</label>
                    <input type="number" id="ingCount" min="0" step="1" value="1" required>
                    <small class="tip">Whole numbers only. A dozen eggs = 12.</small>
                </div>
            </fieldset>

            <!-- Only shown for MEASURED ingredients -->
            <fieldset id="measuredSection">
                <div class="field">
                    <label for="ingCanonicalUnit">Pantry unit</label>
                    <select id="ingCanonicalUnit" ${lockedAttribute}>${makeUnitOptions(MEASURED_UNITS)}</select>
                    <small class="tip">Your pantry keeps track of this ingredient in this unit.</small>
                </div>

                <div class="field">
                    <label for="packageQty">${packageLabel}</label>
                    <input type="number" id="packageQty" min="0" step="0.5" value="1" required>
                </div>

                <div class="field">
                    <label for="packageMode">How is the package measured?</label>
                    <select id="packageMode">
                        <option value="direct">By a unit (e.g. 5.5 cups, 500 g)</option>
                        <option value="servings">By servings (e.g. 20 servings of 2 tbsp)</option>
                    </select>
                </div>

                <fieldset id="directSection">
                    <div class="field">
                        <label for="packageUnit">Package unit</label>
                        <select id="packageUnit">${makeUnitOptions(MEASURED_UNITS)}</select>
                        <small class="tip">We convert this into your pantry unit for you.</small>
                    </div>
                </fieldset>

                <fieldset id="servingSection">
                    <div class="field">
                        <label for="servingAmount">Serving size</label>
                        <div class="inline">
                            <input type="number" id="servingAmount" min="0" step="0.5" value="1" required>
                            <select id="servingUnit">${makeUnitOptions(MEASURED_UNITS)}</select>
                        </div>
                        <small class="tip">Check the nutrition label. Package quantity = number of servings, and
                            each serving is this size.</small>
                    </div>
                </fieldset>
            </fieldset>

            <div class="button-row">
                <button type="submit">${submitText}</button>
                ${cancelButton}
            </div>
        </form>
    `;

    // Set the starting dropdown values
    const typeSelect = document.querySelector("#ingType");
    const canonicalUnitSelect = document.querySelector("#ingCanonicalUnit");
    const packageUnitSelect = document.querySelector("#packageUnit");

    if (existing) {
        typeSelect.value = existing.type;
        if (existing.type === "measured") {
            canonicalUnitSelect.value = existing.unit;
        }
    } else {
        typeSelect.value = "measured";
        canonicalUnitSelect.value = "cup";
    }
    packageUnitSelect.value = canonicalUnitSelect.value;
    document.querySelector("#servingUnit").value = canonicalUnitSelect.value;

    // Every number box in this form highlights its value when clicked
    formCard.querySelectorAll('input[type="number"]').forEach(selectTextOnFocus);

    showCorrectPantrySections();

    // Event listeners for the form
    typeSelect.addEventListener("change", showCorrectPantrySections);
    document.querySelector("#packageMode").addEventListener("change", showCorrectPantrySections);
    canonicalUnitSelect.addEventListener("change", () => {
        // Make the package unit match the pantry unit to save the user a click
        packageUnitSelect.value = canonicalUnitSelect.value;
    });
    document.querySelector("#pantryForm").addEventListener("submit", handlePantrySubmit);

    if (existing) {
        document.querySelector("#cancelTopUp").addEventListener("click", () => {
            pantryFormIngredientId = null;
            renderPantryForm();
        });
    }
}

// Shows/hides parts of the form depending on the type and package mode chosen.
// We also DISABLE the hidden parts so the browser doesn't check their
// "required" fields (a disabled fieldset is skipped when the form is checked).
function showCorrectPantrySections() {
    const type = document.querySelector("#ingType").value;
    const packageMode = document.querySelector("#packageMode").value;

    const discreteSection = document.querySelector("#discreteSection");
    const measuredSection = document.querySelector("#measuredSection");
    const directSection = document.querySelector("#directSection");
    const servingSection = document.querySelector("#servingSection");

    const isDiscrete = type === "discrete";
    discreteSection.hidden = !isDiscrete;
    discreteSection.disabled = !isDiscrete;
    measuredSection.hidden = isDiscrete;
    measuredSection.disabled = isDiscrete;

    const usingServings = packageMode === "servings";
    directSection.hidden = usingServings;
    directSection.disabled = usingServings;
    servingSection.hidden = !usingServings;
    servingSection.disabled = !usingServings;
}

// Works out how much a measured package adds, IN THE PANTRY UNIT.
// Gives back null if the units can't be converted.
function calculatePackageAmount(pantryUnit) {
    const packageQty = Number(document.querySelector("#packageQty").value);
    const packageMode = document.querySelector("#packageMode").value;

    if (packageMode === "direct") {
        // Example: 500 g package, pantry unit oz -> convert 500 g into oz
        const packageUnit = document.querySelector("#packageUnit").value;
        return convertUnit(packageQty, packageUnit, pantryUnit);
    }

    // Using servings. Example: 20 servings of 2 tbsp, pantry unit cup
    const servingAmount = Number(document.querySelector("#servingAmount").value);
    const servingUnit = document.querySelector("#servingUnit").value;

    // First find how big ONE serving is in the pantry unit
    const oneServingInPantryUnit = convertUnit(servingAmount, servingUnit, pantryUnit);
    if (oneServingInPantryUnit === null) {
        return null;
    }
    // Then multiply by the number of servings
    return packageQty * oneServingInPantryUnit;
}

// Runs when the Add / Top Up form is submitted
function handlePantrySubmit(event) {
    event.preventDefault(); // stop the page from reloading

    const name = document.querySelector("#ingName").value.trim();
    const type = document.querySelector("#ingType").value;

    if (name === "") {
        showFlash("Please enter a name for the ingredient.", "error");
        return;
    }

    // The form uses "novalidate", so we check for empty amount boxes ourselves.
    // ":enabled" skips the boxes in hidden (disabled) sections of the form.
    const amountBoxes = document.querySelectorAll('#pantryForm input[type="number"]:enabled');
    for (const box of amountBoxes) {
        if (box.value.trim() === "") {
            showFlash("Please fill in every amount box.", "error");
            return;
        }
    }

    // Work out the amount to add and the unit it is stored in
    let amountToAdd = 0;
    let pantryUnit = "unit";

    if (type === "discrete") {
        // Discrete items are whole counts, so round to the nearest whole number
        amountToAdd = Math.round(Number(document.querySelector("#ingCount").value));
        pantryUnit = "unit";
    } else {
        pantryUnit = document.querySelector("#ingCanonicalUnit").value;
        amountToAdd = calculatePackageAmount(pantryUnit);

        if (amountToAdd === null) {
            showFlash("Those units can't be converted (for example, cups can't become grams).", "error");
            return;
        }
    }

    if (isNaN(amountToAdd) || amountToAdd < 0) {
        showFlash("Please enter an amount of 0 or more.", "error");
        return;
    }

    const ingredients = getPantryIngredients();

    if (pantryFormIngredientId !== null) {
        // ----- TOP UP an existing ingredient -----
        const ingredient = ingredients.find((item) => item.id === pantryFormIngredientId);
        ingredient.name = name;
        ingredient.quantity = cleanNumber(ingredient.quantity + amountToAdd);
        savePantryIngredients(ingredients);
        showFlash(`${name} topped up! You now have ${formatAmount(ingredient.quantity, ingredient.unit)}.`, "success");
    } else {
        // ----- ADD a new ingredient -----
        // Don't allow two ingredients with the same name
        const duplicate = ingredients.find((item) => item.name.toLowerCase() === name.toLowerCase());
        if (duplicate) {
            showFlash(`${name} is already in your pantry. Use "Top Up" instead.`, "error");
            return;
        }

        const newIngredient = {
            id: makeId(),
            name: name,
            type: type,
            quantity: cleanNumber(amountToAdd),
            unit: pantryUnit
        };
        ingredients.push(newIngredient);
        savePantryIngredients(ingredients);
        showFlash(`${name} added to your pantry!`, "success");
    }

    // Reset the form back to "Add Ingredient" and redraw the list
    pantryFormIngredientId = null;
    renderPantryForm();
    renderPantryList();
}
// ************************ End Pantry Page Section ************************


// ************************ Recipes Page Section ***************************
// The Recipes page has 3 "screens": "list", "form" (add/edit) and "detail" (view one recipe)
let recipeScreen = "list";
let selectedRecipeId = null;   // which recipe we are viewing or editing (null = new recipe)
let recipeScale = 1;           // 0.5, 1 or 2

// Switches between the list, form and detail screens
function showRecipeScreen(screenName, recipeId) {
    recipeScreen = screenName;
    selectedRecipeId = recipeId;
    renderRecipesPage();
    window.scrollTo(0, 0);
}

// Draws whichever recipe screen is active
function renderRecipesPage() {
    // Make (or reuse) a container inside <main> for the recipes page
    let page = document.querySelector("#recipesPage");
    if (!page) {
        page = document.createElement("div");
        page.id = "recipesPage";
        main.appendChild(page);
    }

    if (recipeScreen === "form") {
        renderRecipeForm(page);
    } else if (recipeScreen === "detail") {
        renderRecipeDetail(page);
    } else {
        renderRecipeList(page);
    }
}

// ----- Screen 1: list of all recipes -----
function renderRecipeList(page) {
    const recipes = getRecipes();

    let cardsHtml = "";
    if (recipes.length === 0) {
        cardsHtml = `<p class="empty">No recipes yet. Click "New Recipe" to add your first one!</p>`;
    }

    for (const recipe of recipes) {
        // Show the image if there is one, otherwise a plate emoji
        let imageHtml = `<div class="recipe-thumb placeholder">🍽️</div>`;
        if (recipe.imageUrl) {
            // onerror hides the image if the link is broken
            imageHtml = `<img class="recipe-thumb" src="${escapeHtml(recipe.imageUrl)}" alt="${escapeHtml(recipe.name)}" onerror="this.hidden = true">`;
        }

        const count = recipe.ingredients.length;
        cardsHtml += `
            <article class="recipe-card">
                ${imageHtml}
                <div class="recipe-card-body">
                    <h3>${escapeHtml(recipe.name)}</h3>
                    <p class="muted">${count} ${pluralize(count, "ingredient")}</p>
                    <div class="item-actions">
                        <button type="button" data-view-recipe-id="${recipe.id}">View</button>
                        <button type="button" class="secondary" data-edit-recipe-id="${recipe.id}">Edit</button>
                        <button type="button" class="danger" data-delete-recipe-id="${recipe.id}">Delete</button>
                    </div>
                </div>
            </article>
        `;
    }

    page.innerHTML = `
        <section class="card">
            <div class="row-between">
                <h2>Your Recipes</h2>
                <button type="button" id="newRecipeButton">+ New Recipe</button>
            </div>
            <div class="recipe-grid">${cardsHtml}</div>
        </section>
    `;

    // Button listeners
    document.querySelector("#newRecipeButton").addEventListener("click", () => {
        showRecipeScreen("form", null);
    });

    page.querySelectorAll("[data-view-recipe-id]").forEach((button) => {
        button.addEventListener("click", () => {
            recipeScale = 1; // always start a recipe at 1x
            showRecipeScreen("detail", button.dataset.viewRecipeId);
        });
    });

    page.querySelectorAll("[data-edit-recipe-id]").forEach((button) => {
        button.addEventListener("click", () => {
            showRecipeScreen("form", button.dataset.editRecipeId);
        });
    });

    page.querySelectorAll("[data-delete-recipe-id]").forEach((button) => {
        button.addEventListener("click", () => {
            deleteRecipe(button.dataset.deleteRecipeId);
        });
    });
}

// Removes a recipe (after asking the user to confirm)
function deleteRecipe(recipeId) {
    const recipe = findRecipe(recipeId);
    if (!recipe) {
        return;
    }
    if (!confirm(`Delete the recipe "${recipe.name}"?`)) {
        return;
    }

    const remaining = getRecipes().filter((item) => item.id !== recipeId);
    saveRecipes(remaining);
    showFlash(`"${recipe.name}" deleted.`, "success");
    showRecipeScreen("list", null);
}

// ----- Screen 2: add / edit form -----
function renderRecipeForm(page) {
    const existing = findRecipe(selectedRecipeId);
    const pantry = getPantryIngredients();

    let title = "New Recipe";
    let nameValue = "";
    let instructionsValue = "";
    let imageValue = "";
    if (existing) {
        title = `Edit Recipe: ${escapeHtml(existing.name)}`;
        nameValue = escapeHtml(existing.name);
        instructionsValue = escapeHtml(existing.instructions);
        imageValue = escapeHtml(existing.imageUrl);
    }

    let pantryTip = `<small class="tip">Pick ingredients from your pantry. Discrete items (like eggs) are
        always measured in "unit", so their unit box locks.</small>`;
    if (pantry.length === 0) {
        pantryTip = `<p class="tip warning">Your pantry is empty. Add ingredients on the Pantry page first,
            then come back to add them to this recipe.</p>`;
    }

    page.innerHTML = `
        <section class="card">
            <h2>${title}</h2>
            <!-- novalidate: step="0.5" makes the arrows move by 0.5, but the browser would then
                 block values like 0.25. handleRecipeSubmit() checks the form instead. -->
            <form id="recipeForm" novalidate>
                <div class="field">
                    <label for="formRecipeName">Recipe name</label>
                    <input type="text" id="formRecipeName" value="${nameValue}" placeholder="e.g. Pancakes" required>
                </div>

                <div class="field">
                    <label for="formRecipeInstructions">Instructions</label>
                    <textarea id="formRecipeInstructions" rows="6" required>${instructionsValue}</textarea>
                </div>

                <div class="field">
                    <label for="formRecipeImage">Image URL (optional)</label>
                    <input type="url" id="formRecipeImage" value="${imageValue}" placeholder="https://...">
                    <small class="tip">Paste a link to a picture online. Leave blank for no image.</small>
                </div>

                <fieldset>
                    <legend>Ingredients</legend>
                    ${pantryTip}
                    <div id="recipeIngredientRows"></div>
                    <button type="button" class="secondary" id="addRecipeIngredientRow" ${pantry.length === 0 ? "disabled" : ""}>
                        + Add Ingredient
                    </button>
                </fieldset>

                <div class="button-row">
                    <button type="submit">Save Recipe</button>
                    <button type="button" class="secondary" id="cancelRecipeForm">Cancel</button>
                </div>
            </form>
        </section>
    `;

    // Fill in the ingredient rows
    if (existing) {
        for (const entry of existing.ingredients) {
            addRecipeIngredientRow(entry);
        }
    } else if (pantry.length > 0) {
        // A new recipe starts with one empty row (default quantity 1)
        addRecipeIngredientRow({ ingredientId: "", quantity: 1, unit: "unit" });
    }

    // Button listeners
    document.querySelector("#addRecipeIngredientRow").addEventListener("click", () => {
        addRecipeIngredientRow({ ingredientId: "", quantity: 1, unit: "unit" });
    });

    document.querySelector("#cancelRecipeForm").addEventListener("click", () => {
        if (existing) {
            showRecipeScreen("detail", existing.id);
        } else {
            showRecipeScreen("list", null);
        }
    });

    document.querySelector("#recipeForm").addEventListener("submit", handleRecipeSubmit);
}

// Adds one ingredient row (ingredient dropdown + quantity + unit + remove button)
// entry looks like: { ingredientId: "...", quantity: 1, unit: "cup" }
function addRecipeIngredientRow(entry) {
    const pantry = getPantryIngredients();

    // Build the ingredient dropdown from what is in the pantry
    let ingredientOptions = `<option value="">Choose an ingredient</option>`;
    for (const ingredient of pantry) {
        ingredientOptions += `<option value="${ingredient.id}">${escapeHtml(ingredient.name)} (${ingredient.type})</option>`;
    }

    const row = document.createElement("div");
    row.className = "recipe-ingredient-row";
    row.innerHTML = `
        <select class="row-ingredient" aria-label="Ingredient" required>${ingredientOptions}</select>
        <input type="number" class="row-quantity" aria-label="Quantity" min="0" step="0.5" value="${entry.quantity}" required>
        <select class="row-unit" aria-label="Unit">${makeUnitOptions(RECIPE_UNITS)}</select>
        <button type="button" class="danger row-remove" title="Remove this ingredient">✕</button>
    `;
    document.querySelector("#recipeIngredientRows").appendChild(row);

    // Set the starting values
    // (if the saved ingredient was deleted from the pantry, the dropdown stays on "Choose an ingredient")
    row.querySelector(".row-ingredient").value = entry.ingredientId;
    row.querySelector(".row-unit").value = entry.unit;
    lockUnitIfDiscrete(row);
    selectTextOnFocus(row.querySelector(".row-quantity"));

    // Listeners for this row
    row.querySelector(".row-ingredient").addEventListener("change", () => {
        lockUnitIfDiscrete(row);
    });
    row.querySelector(".row-remove").addEventListener("click", () => {
        row.remove();
    });
}

// If the chosen ingredient is discrete (like eggs), force the unit to "unit" and lock it
function lockUnitIfDiscrete(row) {
    const ingredientId = row.querySelector(".row-ingredient").value;
    const unitSelect = row.querySelector(".row-unit");
    const ingredient = findPantryIngredient(ingredientId);

    if (ingredient && ingredient.type === "discrete") {
        unitSelect.value = "unit";
        unitSelect.disabled = true;
    } else {
        unitSelect.disabled = false;
        // For measured ingredients, "unit" makes no sense, so start with the pantry unit instead
        if (ingredient && unitSelect.value === "unit") {
            unitSelect.value = ingredient.unit;
        }
    }
}

// Runs when the recipe form is submitted
function handleRecipeSubmit(event) {
    event.preventDefault(); // stop the page from reloading

    const name = document.querySelector("#formRecipeName").value.trim();
    const instructions = document.querySelector("#formRecipeInstructions").value.trim();
    const imageUrl = document.querySelector("#formRecipeImage").value.trim();

    if (name === "" || instructions === "") {
        showFlash("A recipe needs a name and instructions.", "error");
        return;
    }

    // Read every ingredient row into a list
    const recipeIngredients = [];
    const rows = document.querySelectorAll(".recipe-ingredient-row");
    for (const row of rows) {
        const ingredientId = row.querySelector(".row-ingredient").value;
        const quantity = Number(row.querySelector(".row-quantity").value);
        const unit = row.querySelector(".row-unit").value;

        if (ingredientId === "") {
            showFlash("Please choose an ingredient in every row (or remove the empty row).", "error");
            return;
        }
        if (isNaN(quantity) || quantity <= 0) {
            showFlash("Every ingredient quantity must be more than 0.", "error");
            return;
        }

        recipeIngredients.push({ ingredientId: ingredientId, quantity: quantity, unit: unit });
    }

    const recipes = getRecipes();
    let savedId = selectedRecipeId;
    const existing = recipes.find((recipe) => recipe.id === selectedRecipeId);

    if (existing) {
        // ----- UPDATE the existing recipe -----
        existing.name = name;
        existing.instructions = instructions;
        existing.imageUrl = imageUrl;
        existing.ingredients = recipeIngredients;
    } else {
        // ----- CREATE a new recipe -----
        savedId = makeId();
        recipes.push({
            id: savedId,
            name: name,
            instructions: instructions,
            imageUrl: imageUrl,
            ingredients: recipeIngredients
        });
    }

    saveRecipes(recipes);
    showFlash(`"${name}" saved!`, "success");
    recipeScale = 1;
    showRecipeScreen("detail", savedId);
}

// ----- Screen 3: view one recipe -----
function renderRecipeDetail(page) {
    const recipe = findRecipe(selectedRecipeId);

    // The recipe might have been deleted, so go back to the list
    if (!recipe) {
        showRecipeScreen("list", null);
        return;
    }

    let imageHtml = "";
    if (recipe.imageUrl) {
        imageHtml = `<img class="recipe-hero" src="${escapeHtml(recipe.imageUrl)}" alt="${escapeHtml(recipe.name)}" onerror="this.hidden = true">`;
    }

    page.innerHTML = `
        <section class="card recipe-detail">
            <button type="button" class="secondary" id="backToRecipes">← Back to recipes</button>
            <h2>${escapeHtml(recipe.name)}</h2>
            ${imageHtml}

            <div class="row-between">
                <h3>Ingredients</h3>
                <div class="scale-buttons">
                    <span class="muted">Scale:</span>
                    <button type="button" data-scale="0.5">½×</button>
                    <button type="button" data-scale="1">1×</button>
                    <button type="button" data-scale="2">2×</button>
                </div>
            </div>
            <ul id="recipeNeedList" class="need-list"></ul>

            <h3>Instructions</h3>
            <p class="instructions">${escapeHtml(recipe.instructions)}</p>

            <div class="button-row">
                <button type="button" id="cookRecipeButton">🍳 Cook Recipe</button>
                <button type="button" class="secondary" id="editRecipeButton">Edit</button>
                <button type="button" class="danger" id="deleteRecipeButton">Delete</button>
            </div>
        </section>
    `;

    renderNeedList(recipe);

    // Scale buttons re-draw the ingredient list with the new amounts
    page.querySelectorAll("[data-scale]").forEach((button) => {
        button.addEventListener("click", () => {
            recipeScale = Number(button.dataset.scale);
            renderNeedList(recipe);
        });
    });

    document.querySelector("#backToRecipes").addEventListener("click", () => {
        showRecipeScreen("list", null);
    });
    document.querySelector("#editRecipeButton").addEventListener("click", () => {
        showRecipeScreen("form", recipe.id);
    });
    document.querySelector("#deleteRecipeButton").addEventListener("click", () => {
        deleteRecipe(recipe.id);
    });
    document.querySelector("#cookRecipeButton").addEventListener("click", () => {
        cookRecipe(recipe);
    });
}

// Compares ONE recipe ingredient with the pantry at the current scale.
// Gives back an object that tells us everything we need:
//   pantryItem   - the pantry ingredient (or undefined if it was deleted)
//   neededQty    - how much the recipe needs, in the RECIPE's unit
//   neededInPantryUnit - the same amount, converted to the PANTRY's unit
//   problem      - null if all good, or "missing", "mismatch", "insufficient"
function checkRecipeIngredient(entry, scale) {
    const pantryItem = findPantryIngredient(entry.ingredientId);
    const neededQty = entry.quantity * scale;

    if (!pantryItem) {
        return { pantryItem: pantryItem, neededQty: neededQty, neededInPantryUnit: null, problem: "missing" };
    }

    const neededInPantryUnit = convertUnit(neededQty, entry.unit, pantryItem.unit);

    if (neededInPantryUnit === null) {
        return { pantryItem: pantryItem, neededQty: neededQty, neededInPantryUnit: null, problem: "mismatch" };
    }

    // The tiny 0.0001 allows for small rounding errors in decimal math
    if (neededInPantryUnit > pantryItem.quantity + 0.0001) {
        return { pantryItem: pantryItem, neededQty: neededQty, neededInPantryUnit: neededInPantryUnit, problem: "insufficient" };
    }

    return { pantryItem: pantryItem, neededQty: neededQty, neededInPantryUnit: neededInPantryUnit, problem: null };
}

// Draws the "needed ingredients" list on the recipe page, using the current scale
function renderNeedList(recipe) {
    // Highlight the active scale button
    document.querySelectorAll("[data-scale]").forEach((button) => {
        if (Number(button.dataset.scale) === recipeScale) {
            button.classList.add("active");
        } else {
            button.classList.remove("active");
        }
    });

    const listElement = document.querySelector("#recipeNeedList");

    if (recipe.ingredients.length === 0) {
        listElement.innerHTML = `<li class="empty">This recipe has no ingredients.</li>`;
        return;
    }

    let listHtml = "";
    for (const entry of recipe.ingredients) {
        const check = checkRecipeIngredient(entry, recipeScale);

        let ingredientName = "Deleted ingredient";
        let haveText = "not in your pantry";
        if (check.pantryItem) {
            ingredientName = check.pantryItem.name;
            haveText = `have ${formatAmount(check.pantryItem.quantity, check.pantryItem.unit)}`;
        }
        if (check.problem === "mismatch") {
            haveText += ` — can't convert ${entry.unit} to ${check.pantryItem.unit}`;
        }

        // Any problem means "not enough", so it gets the red + bold style
        let insufficientClass = "";
        if (check.problem !== null) {
            insufficientClass = "insufficient";
        }

        listHtml += `
            <li class="${insufficientClass}">
                <span class="need-name">${escapeHtml(ingredientName)}</span>
                <span class="need-qty">${formatAmount(check.neededQty, entry.unit)}</span>
                <span class="have">(${haveText})</span>
            </li>
        `;
    }
    listElement.innerHTML = listHtml;
}

// Subtracts the (scaled) recipe amounts from the pantry
function cookRecipe(recipe) {
    // STEP 1: Check EVERY ingredient first, so we never subtract half a recipe
    const problems = [];
    for (const entry of recipe.ingredients) {
        const check = checkRecipeIngredient(entry, recipeScale);

        if (check.problem === "missing") {
            problems.push("- An ingredient is missing from your pantry (it may have been deleted).");
        } else if (check.problem === "mismatch") {
            problems.push(`- ${check.pantryItem.name}: can't convert ${entry.unit} to ${check.pantryItem.unit}.`);
        } else if (check.problem === "insufficient") {
            problems.push(`- ${check.pantryItem.name}: need ${formatAmount(check.neededInPantryUnit, check.pantryItem.unit)}, ` +
                `but you only have ${formatAmount(check.pantryItem.quantity, check.pantryItem.unit)}.`);
        }
    }

    if (problems.length > 0) {
        alert("You can't cook this recipe yet:\n\n" + problems.join("\n"));
        return;
    }

    // STEP 2: Everything is available, so subtract from the pantry
    const ingredients = getPantryIngredients();
    for (const entry of recipe.ingredients) {
        const pantryItem = ingredients.find((item) => item.id === entry.ingredientId);
        const amountUsed = convertUnit(entry.quantity * recipeScale, entry.unit, pantryItem.unit);

        pantryItem.quantity = cleanNumber(pantryItem.quantity - amountUsed);

        // Never let the pantry go below 0
        if (pantryItem.quantity < 0) {
            pantryItem.quantity = 0;
        }
    }
    savePantryIngredients(ingredients);

    showFlash("Meal cooked — pantry updated!", "success");
    renderNeedList(recipe); // re-draw so the "have X" numbers update
}
// ************************ End Recipes Page Section ***********************


// ************************ Added View Setup Section ***********************
// The render() function above puts each view's HTML into <main>.
// This function runs right AFTER that and adds the extra parts of each page.
function setupView(viewName) {
    // Highlight the nav button for the current page
    document.querySelectorAll("nav [data-view]").forEach((button) => {
        if (button.dataset.view === viewName) {
            button.setAttribute("aria-current", "page");
        } else {
            button.removeAttribute("aria-current");
        }
    });

    if (viewName === "Home") {
        showHomeWelcome();
    } else if (viewName === "Recipes") {
        recipeScreen = "list"; // clicking "Recipes" always goes back to the list
        renderRecipesPage();
    } else if (viewName === "Pantry") {
        renderPantryPage();
    }
}

// This nav listener is added AFTER the one above, so it runs after render()
document.querySelector("nav").addEventListener("click", (event) => {
    const button = event.target.closest("[data-view]");
    if (!button) return;

    setupView(button.dataset.view);
});

// Set up the first page when the app loads
setupView(currentView);

// ************************ End Added View Setup Section *******************