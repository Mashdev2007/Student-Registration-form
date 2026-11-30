/**
 * Student Registration Portal - Frontend Validation & UI Interactions
 * -------------------------------------------------------------------
 * Note: This is a frontend UI prototype.
 * Form submission is intercepted with `event.preventDefault()` so the page
 * does not reload and no fake database persistence occurs.
 *
 * PHP + MySQL Backend Integration Guide:
 * When connecting `register.php` with a MySQL database:
 *   Option A: Remove `event.preventDefault()` when `isFormValid` is true so
 *             the browser submits the form directly via POST to `register.php`.
 *   Option B: Send the FormData asynchronously using `fetch("register.php", {
 *             method: "POST", body: new FormData(form) })`.
 */

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('registration-form');
  const studentIdInput = document.getElementById('student-id');
  const studentNameInput = document.getElementById('student-name');
  const gmailInput = document.getElementById('gmail-id');
  const phoneInput = document.getElementById('phone-no');
  const deptSelect = document.getElementById('dept');

  const notificationBox = document.getElementById('form-notification');
  const notificationIcon = document.getElementById('notification-icon');
  const notificationTitle = document.getElementById('notification-title');
  const notificationMessage = document.getElementById('notification-message');
  const previewSummary = document.getElementById('preview-summary');
  const dismissNotificationBtn = document.getElementById('dismiss-notification-btn');

  const focusFormBtn = document.getElementById('focus-form-btn');
  const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
  const mobileNavDrawer = document.getElementById('mobile-nav-drawer');
  const deptQuickButtons = document.querySelectorAll('[data-select-dept]');
  const yearSpan = document.getElementById('current-year');

  if (yearSpan) {
    yearSpan.textContent = String(new Date().getFullYear());
  }

  // Track which fields have been touched so premature errors don't appear
  const touchedFields = new Set();

  // Department display names for preview summary
  const DEPARTMENT_LABELS = {
    CSE: 'Computer Science (CSE)',
    IT: 'Information Technology (IT)',
    ECE: 'Electronics (ECE)',
    EEE: 'Electrical Engineering (EEE)',
    MECH: 'Mechanical Engineering (MECH)',
    CIVIL: 'Civil Engineering (CIVIL)',
  };

  /**
   * Validation rules mapped by form field `name` attribute.
   * Returns an error message string if invalid, or empty string "" if valid.
   */
  const validators = {
    Student_ID(rawValue) {
      const value = rawValue.trim();
      if (!value) {
        return 'Student ID is required.';
      }
      if (!/^\d+$/.test(value)) {
        return 'Student ID must contain digits only.';
      }
      if (Number(value) <= 0) {
        return 'Student ID must be a positive number.';
      }
      if (value.length < 4 || value.length > 12) {
        return 'Student ID must be between 4 and 12 digits.';
      }
      return '';
    },

    Student_name(rawValue) {
      const value = rawValue.trim();
      if (!value) {
        return 'Student Name is required.';
      }
      if (value.length < 2) {
        return 'Student Name must be at least 2 characters.';
      }
      if (!/^[A-Za-z][A-Za-z\s.'-]{1,79}$/.test(value)) {
        return 'Please enter a valid name using letters, spaces, dots, or hyphens.';
      }
      return '';
    },

    Gmail_id(rawValue) {
      const value = rawValue.trim();
      if (!value) {
        return 'Gmail ID is required.';
      }
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      if (!emailPattern.test(value)) {
        return 'Please enter a valid email address (e.g., student@gmail.com).';
      }
      return '';
    },

    Phone_no(rawValue) {
      const value = rawValue.trim();
      if (!value) {
        return 'Phone Number is required.';
      }
      if (!/^\+?[\d\s()-]+$/.test(value)) {
        return 'Phone Number may only include digits, spaces, hyphens, or a leading +.';
      }
      const digitsOnly = value.replace(/\D/g, '');
      if (digitsOnly.length < 10 || digitsOnly.length > 13) {
        return 'Phone Number must contain between 10 and 13 digits.';
      }
      return '';
    },

    dept(rawValue) {
      const value = rawValue.trim();
      if (!value || !Object.prototype.hasOwnProperty.call(DEPARTMENT_LABELS, value)) {
        return 'Please select your academic department.';
      }
      return '';
    },
  };

  /**
   * Renders error or valid visual state for a single input control.
   */
  function validateField(inputEl, showErrors = true) {
    if (!inputEl) return true;
    const fieldName = inputEl.getAttribute('name');
    const fieldWrapper = inputEl.closest('.form-field');
    const errorEl = fieldWrapper ? fieldWrapper.querySelector('.field-error') : null;
    const validator = validators[fieldName];

    if (!validator || !fieldWrapper || !errorEl) {
      return true;
    }

    const errorMessage = validator(inputEl.value);
    const isValid = errorMessage === '';

    if (!isValid && showErrors) {
      fieldWrapper.classList.add('has-error');
      fieldWrapper.classList.remove('is-valid');
      inputEl.setAttribute('aria-invalid', 'true');
      errorEl.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
        <span>${escapeHtml(errorMessage)}</span>
      `;
      errorEl.hidden = false;
    } else {
      fieldWrapper.classList.remove('has-error');
      inputEl.removeAttribute('aria-invalid');
      errorEl.textContent = '';
      errorEl.hidden = true;

      if (isValid && inputEl.value.trim() !== '') {
        fieldWrapper.classList.add('is-valid');
      } else {
        fieldWrapper.classList.remove('is-valid');
      }
    }

    return isValid;
  }

  /**
   * Keeps select placeholder visual state synchronized and highlights quick-pick card.
   */
  function syncDepartmentState() {
    if (!deptSelect) return;
    const selectedCode = deptSelect.value;
    deptSelect.classList.toggle('is-placeholder', selectedCode === '');

    deptQuickButtons.forEach((btn) => {
      const code = btn.getAttribute('data-select-dept');
      btn.classList.toggle('is-selected', code === selectedCode);
    });
  }

  /**
   * Shows either a validation error alert or the frontend validation success preview.
   */
  function showNotification(type, title, message, summaryData = null) {
    if (!notificationBox) return;

    notificationBox.classList.remove('notification--success', 'notification--error');
    notificationBox.classList.add(
      type === 'success' ? 'notification--success' : 'notification--error'
    );

    notificationIcon.innerHTML =
      type === 'success'
        ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
             <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
             <polyline points="22 4 12 14.01 9 11.01"></polyline>
           </svg>`
        : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
             <circle cx="12" cy="12" r="10"></circle>
             <line x1="12" y1="8" x2="12" y2="12"></line>
             <line x1="12" y1="16" x2="12.01" y2="16"></line>
           </svg>`;

    notificationTitle.textContent = title;
    notificationMessage.textContent = message;

    if (summaryData && type === 'success') {
      previewSummary.innerHTML = `
        <div class="summary-item">
          <dt>Student ID</dt>
          <dd class="mono-val">${escapeHtml(summaryData.Student_ID)}</dd>
        </div>
        <div class="summary-item">
          <dt>Student Name</dt>
          <dd>${escapeHtml(summaryData.Student_name)}</dd>
        </div>
        <div class="summary-item">
          <dt>Gmail ID</dt>
          <dd>${escapeHtml(summaryData.Gmail_id)}</dd>
        </div>
        <div class="summary-item">
          <dt>Phone Number</dt>
          <dd class="mono-val">${escapeHtml(summaryData.Phone_no)}</dd>
        </div>
        <div class="summary-item">
          <dt>Department</dt>
          <dd>${escapeHtml(DEPARTMENT_LABELS[summaryData.dept] || summaryData.dept)}</dd>
        </div>
      `;
      previewSummary.hidden = false;
    } else {
      previewSummary.innerHTML = '';
      previewSummary.hidden = true;
    }

    notificationBox.hidden = false;
  }

  function hideNotification() {
    if (!notificationBox) return;
    notificationBox.hidden = true;
    previewSummary.innerHTML = '';
    previewSummary.hidden = true;
  }

  /**
   * Escapes HTML special characters before rendering user input into DOM summaries.
   */
  function escapeHtml(text) {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return String(text).replace(/[&<>"']/g, (char) => map[char]);
  }

  // Attach blur & real-time input listeners to all form controls
  const formControls = [
    studentIdInput,
    studentNameInput,
    gmailInput,
    phoneInput,
    deptSelect,
  ].filter(Boolean);

  formControls.forEach((control) => {
    const fieldName = control.getAttribute('name');

    control.addEventListener('blur', () => {
      touchedFields.add(fieldName);
      validateField(control, true);
    });

    const eventType = control.tagName === 'SELECT' ? 'change' : 'input';
    control.addEventListener(eventType, () => {
      if (control === deptSelect) {
        syncDepartmentState();
      }
      if (touchedFields.has(fieldName) || control.closest('.form-field')?.classList.contains('has-error')) {
        validateField(control, true);
      } else {
        validateField(control, false);
      }
    });
  });

  // Form Submission Handler
  if (form) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();

      let firstInvalidControl = null;
      let invalidCount = 0;

      formControls.forEach((control) => {
        const fieldName = control.getAttribute('name');
        touchedFields.add(fieldName);
        const isValid = validateField(control, true);
        if (!isValid) {
          invalidCount += 1;
          if (!firstInvalidControl) {
            firstInvalidControl = control;
          }
        }
      });

      if (invalidCount > 0) {
        showNotification(
          'error',
          'Please check your registration details',
          `${invalidCount} ${invalidCount === 1 ? 'field requires' : 'fields require'} attention before continuing.`
        );
        if (firstInvalidControl) {
          firstInvalidControl.focus();
        }
        return;
      }

      // Collect sanitized frontend payload matching PHP POST field names
      const validatedPayload = {
        Student_ID: studentIdInput.value.trim(),
        Student_name: studentNameInput.value.trim(),
        Gmail_id: gmailInput.value.trim(),
        Phone_no: phoneInput.value.trim(),
        dept: deptSelect.value.trim(),
      };

      showNotification(
        'success',
        'Validation Successful — Registration Preview Ready',
        'All academic fields passed frontend validation. Because this is a UI prototype without a connected database, your details have not been saved permanently.',
        validatedPayload
      );

      notificationBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    // Form Reset Handler
    form.addEventListener('reset', () => {
      // Wait one tick so native reset clears values before re-syncing UI state
      window.setTimeout(() => {
        touchedFields.clear();
        formControls.forEach((control) => {
          const wrapper = control.closest('.form-field');
          const errorEl = wrapper ? wrapper.querySelector('.field-error') : null;
          if (wrapper) {
            wrapper.classList.remove('has-error', 'is-valid');
          }
          control.removeAttribute('aria-invalid');
          if (errorEl) {
            errorEl.textContent = '';
            errorEl.hidden = true;
          }
        });
        syncDepartmentState();
        hideNotification();
      }, 0);
    });
  }

  // Notification dismiss button
  if (dismissNotificationBtn) {
    dismissNotificationBtn.addEventListener('click', hideNotification);
  }

  // Header CTA focuses the first form field smoothly
  if (focusFormBtn && studentIdInput) {
    focusFormBtn.addEventListener('click', () => {
      const card = document.getElementById('registration-card');
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      window.setTimeout(() => {
        studentIdInput.focus({ preventScroll: true });
      }, 220);
    });
  }

  // Interactive Department Cards pre-select the dropdown and scroll to form
  deptQuickButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const deptCode = button.getAttribute('data-select-dept');
      if (!deptSelect || !deptCode) return;

      deptSelect.value = deptCode;
      touchedFields.add('dept');
      syncDepartmentState();
      validateField(deptSelect, true);

      const card = document.getElementById('registration-card');
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      window.setTimeout(() => {
        deptSelect.focus({ preventScroll: true });
      }, 220);
    });
  });

  // Mobile navigation drawer toggle
  if (mobileMenuToggle && mobileNavDrawer) {
    mobileMenuToggle.addEventListener('click', () => {
      const isExpanded = mobileMenuToggle.getAttribute('aria-expanded') === 'true';
      mobileMenuToggle.setAttribute('aria-expanded', String(!isExpanded));
      mobileNavDrawer.hidden = isExpanded;
    });

    mobileNavDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileMenuToggle.setAttribute('aria-expanded', 'false');
        mobileNavDrawer.hidden = true;
      });
    });
  }

  // Initialize department select state on load
  syncDepartmentState();
});
