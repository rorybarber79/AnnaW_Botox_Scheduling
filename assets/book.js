// Logic for book.html

const serviceSelect = document.getElementById('service');
const dateInput = document.getElementById('date');
const slotsGrid = document.getElementById('slots-grid');
const slotsEmpty = document.getElementById('slots-empty');
const form = document.getElementById('booking-form');
const formWrapper = document.getElementById('booking-form-wrapper');
const confirmation = document.getElementById('confirmation');
const confirmationDetails = document.getElementById('confirmation-details');

let selectedSlot = null;

// Populate service dropdown.
SERVICES.forEach((svc) => {
  const opt = document.createElement('option');
  opt.value = svc.id;
  opt.textContent = `${svc.name} (${svc.duration} min)`;
  serviceSelect.appendChild(opt);
});

// Restrict date picker to today or later.
const today = new Date();
const todayStr = today.toISOString().split('T')[0];
dateInput.min = todayStr;

function renderSlots() {
  const dateStr = dateInput.value;
  selectedSlot = null;
  slotsGrid.innerHTML = '';

  if (!dateStr) {
    slotsEmpty.style.display = 'block';
    return;
  }

  const slots = getAvailableSlots(dateStr);

  if (slots.length === 0) {
    slotsEmpty.textContent = 'No slots available for this date. Please choose another day.';
    slotsEmpty.style.display = 'block';
    return;
  }

  slotsEmpty.style.display = 'none';
  slots.forEach((slot) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'slot-btn';
    btn.textContent = slot;
    btn.addEventListener('click', () => {
      document.querySelectorAll('.slot-btn').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedSlot = slot;
      document.getElementById('slot-error').style.display = 'none';
    });
    slotsGrid.appendChild(btn);
  });
}

dateInput.addEventListener('change', renderSlots);
renderSlots();

function showError(id, show) {
  document.getElementById(id).style.display = show ? 'block' : 'none';
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isValidPhone(value) {
  const digits = value.replace(/\D/g, '');
  return digits.length >= 7;
}

form.addEventListener('submit', (e) => {
  e.preventDefault();

  const service = serviceSelect.value;
  const date = dateInput.value;
  const name = document.getElementById('name').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const email = document.getElementById('email').value.trim();
  const notes = document.getElementById('notes').value.trim();

  let valid = true;

  if (!date) {
    showError('date-error', true);
    valid = false;
  } else {
    showError('date-error', false);
  }

  if (!selectedSlot) {
    showError('slot-error', true);
    valid = false;
  } else {
    showError('slot-error', false);
  }

  if (!name) {
    showError('name-error', true);
    valid = false;
  } else {
    showError('name-error', false);
  }

  if (!isValidPhone(phone)) {
    showError('phone-error', true);
    valid = false;
  } else {
    showError('phone-error', false);
  }

  if (!isValidEmail(email)) {
    showError('email-error', true);
    valid = false;
  } else {
    showError('email-error', false);
  }

  if (!service) {
    valid = false;
  }

  if (!valid) {
    return;
  }

  // Re-check the slot hasn't been taken since the page loaded (same-browser only).
  const stillAvailable = getAvailableSlots(date).includes(selectedSlot);
  if (!stillAvailable) {
    renderSlots();
    showError('slot-error', true);
    document.getElementById('slot-error').textContent =
      'That slot was just taken. Please pick another time.';
    return;
  }

  const booking = addBooking({
    service,
    date,
    time: selectedSlot,
    name,
    phone,
    email,
    notes,
  });

  formWrapper.style.display = 'none';
  confirmation.style.display = 'block';
  confirmationDetails.textContent =
    `${getServiceName(booking.service)} on ${booking.date} at ${booking.time} ` +
    `for ${booking.name}. A confirmation has been recorded.`;
});
