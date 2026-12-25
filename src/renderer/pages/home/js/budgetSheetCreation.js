import {
  initCategoryToolsListeners,
  stagedChanges,
  updateNewCategoryInput,
  isAddingCategory
} from '../../budgeting/js/settings.js';
import { stagedChangesCleanup } from '../../budgeting/js/handleStagedChanges.js';
import { moveToPage } from '../../../main.js';

const openModalButton = document.querySelector('.open-settings-button');
const modal = document.getElementById('settings');
const modalBackButton = document.querySelector('.back-button');
const submitButton = document.querySelector('.submit-button');
const titleInput = document.querySelector('.new-title');
const periodDropdown = document.querySelector('.period-dropdown');
const budgetAmount = document.querySelector('.budget-amount');
const categories = document.querySelector('.categories');

export function initBudgetSheetCreationListeners() {
  openModalButton.addEventListener('click', () => {
    periodDropdown.value = 'monthly';
    modal.showModal();
  });

  titleInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      titleInput.blur();
    }
  });

  budgetAmount.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
    }

    if (e.key === 'Enter') {
      budgetAmount.blur();
    }
  });

  budgetAmount.addEventListener('blur', () => {
    if (budgetAmount.value < 0) budgetAmount.value = 0;
    if (budgetAmount.value > 100000000000) budgetAmount.value = 99999999999;
    budgetAmount.value = Number(budgetAmount.value).toFixed(2);
  });

  // Check for budget sheet creation
  submitButton.addEventListener('click', async () => {
    if (budgetAmount.value === '') {
      budgetAmount.classList.add('invalid');
      budgetAmount.placeholder = 'CANNOT BE EMPTY';
      return;
    } else {
      budgetAmount.classList.remove('invalid');
      budgetAmount.placeholder = '1234.56';
      budgetAmount.value = Number(budgetAmount.value).toFixed(2);
    }

    // Creates new sheet and POSTs to budget sheet db
    const sheetId = crypto.randomUUID();
    const today = new Date();
    let year = today.getFullYear();
    let month = String(today.getMonth() + 1).padStart(2, '0');
    let day = String(today.getDate()).padStart(2, '0');
    const todayISO = `${year}-${month}-${day}`;

    const period = periodDropdown.value;
    let title = titleInput.value.trim();
    if (title === '') title = titleInput.placeholder;
    await window.db.createNewBudgetSheet(sheetId, title, todayISO, period);

    // Sets up the budgeting period and POSTs to budget amount db
    const budgetId = crypto.randomUUID();
    const budget = budgetAmount.value;
    let effectiveFrom;
    switch (periodDropdown.value) {
      case 'daily':
        break;
      case 'weekly':
      case 'biweekly':
        // Check for underflow
        if (today.getDay() !== 0) {
          day = today.getDate() - today.getDay();
          const date = new Date(today.getFullYear(), today.getMonth(), day);
          year = date.getFullYear();
          month = String(date.getMonth() + 1).padStart(2, '0');
          day = String(date.getDate()).padStart(2, '0');
          break;
        }
        break;
      case 'monthly':
        day = '01';
        break;
      case 'yearly':
        day = '01';
        month = '01';
        break;
    }
    effectiveFrom = `${year}-${month}-${day}`;
    await window.db.createNewBudgetAmount(budgetId, budget, effectiveFrom, null, sheetId);

    // Cleans up category list changes and POSTs to categories db
    stagedChangesCleanup(stagedChanges);
    await window.db.upsertCategories(stagedChanges, sheetId);

    // Setup sheet id to retrieve upon page traversal
    await window.data.setSheetId(sheetId);
    modal.close();
    moveToPage('../budgeting/sheet.html');
  });

  // Resets budget sheet creation page to blank
  modalBackButton.addEventListener('click', () => {
    modal.close();
    budgetAmount.classList.remove('invalid');
    budgetAmount.value = '';
    budgetAmount.placeholder = '1234.56';
    titleInput.value = '';

    const keep = document.getElementById('category-input');
    categories.innerHTML = '';
    categories.appendChild(keep);
    updateNewCategoryInput();
    if (isAddingCategory) keep.classList.remove('display-none');
  });
}

initCategoryToolsListeners();
