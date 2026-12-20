(function () {
  "use strict";

  var form = document.getElementById("recipe-form");
  if (!form) { return; }

  var nameInput = form.querySelector('input[name="name"]');
  var descInput = form.querySelector('textarea[name="description"]');
  var list = document.getElementById("ingredientList");
  var template = document.getElementById("ingredientTemplate");
  var addBtn = document.getElementById("addIngredientBtn");
  var totalForms = form.querySelector('input[name$="-TOTAL_FORMS"]');
  var checkUrl = form.dataset.checkUrl;
  var excludeId = form.dataset.excludeId || "";

  // ---------- helpers ----------
  function notBlank(field, label) {
    if (field.value.length > 0 && field.value.trim() === "") {
      field.setCustomValidity(label + " cannot contain only spaces.");
      return false;
    }
    return true;
  }

  function activeRows() {
    return Array.prototype.filter.call(
      list.querySelectorAll(".ingredient-row"),
      function (row) { return !row.classList.contains("is-deleted"); }
    );
  }

  // ---------- recipe name: whitespace + live uniqueness (asks the server) ----------
  var nameTaken = false;
  var checkTimer = null;
  var checkCounter = 0;

  function validateName() {
    nameInput.setCustomValidity("");
    if (!notBlank(nameInput, "Recipe name")) { return false; }
    if (nameTaken) {
      nameInput.setCustomValidity("A recipe with this name already exists.");
      return false;
    }
    return true;
  }

  function askServer() {
    var value = nameInput.value.trim();
    var ticket = ++checkCounter;
    if (!value) { nameTaken = false; validateName(); return; }
    var url = checkUrl + "?name=" + encodeURIComponent(value) +
      (excludeId ? "&exclude=" + encodeURIComponent(excludeId) : "");
    fetch(url, { headers: { "Accept": "application/json" }, credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.json() : { taken: false }; })
      .then(function (data) {
        if (ticket !== checkCounter) { return; } // a newer keystroke superseded this answer
        nameTaken = Boolean(data.taken);
        validateName();
        if (nameTaken) { nameInput.reportValidity(); }
      })
      .catch(function () { /* the server re-checks on submit anyway */ });
  }

  nameInput.addEventListener("input", function () {
    nameTaken = false;
    validateName();
    clearTimeout(checkTimer);
    checkTimer = setTimeout(askServer, 350);
  });
  nameInput.addEventListener("change", function () { clearTimeout(checkTimer); askServer(); });

  descInput.addEventListener("input", function () {
    descInput.setCustomValidity("");
    notBlank(descInput, "Description / instructions");
  });

  // ---------- ingredient rows ----------
  function refreshRows() {
    var rows = activeRows();
    rows.forEach(function (row, i) {
      var labels = row.querySelectorAll("label");
      labels[0].textContent = "Ingredient " + (i + 1) + " name";
      labels[1].textContent = "Ingredient " + (i + 1) + " quantity";
      row.querySelector(".btn-remove").setAttribute("aria-label", "Remove ingredient " + (i + 1));
      row.querySelector(".btn-remove").disabled = rows.length <= 1;
      row.querySelector(".ingredient-name").required = true;
      row.querySelector(".ingredient-qty").required = true;
    });
  }

  function validateIngredients() {
    var rows = activeRows();
    var counts = {};
    rows.forEach(function (row) {
      var key = row.querySelector(".ingredient-name").value.trim().toLowerCase();
      if (key) { counts[key] = (counts[key] || 0) + 1; }
    });
    var ok = true;
    rows.forEach(function (row) {
      var nameField = row.querySelector(".ingredient-name");
      var qtyField = row.querySelector(".ingredient-qty");
      nameField.setCustomValidity("");
      qtyField.setCustomValidity("");
      if (!notBlank(nameField, "Ingredient name")) { ok = false; }
      else if (counts[nameField.value.trim().toLowerCase()] > 1) {
        nameField.setCustomValidity("Duplicate ingredient: each ingredient can only appear once in a recipe.");
        ok = false;
      }
      if (!notBlank(qtyField, "Quantity")) { ok = false; }
    });
    return ok;
  }

  function removeRow(row) {
    if (activeRows().length <= 1) { return; }
    row.classList.add("is-deleted");
    row.hidden = true;
    row.querySelector('input[type="checkbox"][name$="-DELETE"]').checked = true;
    row.querySelectorAll("input").forEach(function (input) {
      input.required = false;
      input.setCustomValidity("");
    });
    refreshRows();
    validateIngredients();
  }

  list.addEventListener("click", function (e) {
    var btn = e.target.closest(".btn-remove");
    if (btn) { removeRow(btn.closest(".ingredient-row")); }
  });
  list.addEventListener("input", validateIngredients);
  list.addEventListener("change", validateIngredients);

  addBtn.addEventListener("click", function () {
    var index = parseInt(totalForms.value, 10);
    list.insertAdjacentHTML("beforeend", template.innerHTML.replace(/__prefix__/g, index));
    totalForms.value = index + 1;
    refreshRows();
    var rows = list.querySelectorAll(".ingredient-row");
    rows[rows.length - 1].querySelector(".ingredient-name").focus();
  });

  // rows the server re-rendered as deleted must not block the browser's own validation
  list.querySelectorAll(".ingredient-row.is-deleted input").forEach(function (input) { input.required = false; });
  refreshRows();

  // ---------- submit ----------
  form.addEventListener("submit", function (e) {
    var okName = validateName();
    var okIng = validateIngredients();
    descInput.setCustomValidity("");
    var okDesc = notBlank(descInput, "Description / instructions");
    if (!(okName && okIng && okDesc) || !form.checkValidity()) {
      e.preventDefault();
      form.reportValidity();
    }
  });
})();
