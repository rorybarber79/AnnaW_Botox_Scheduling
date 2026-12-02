// Logic for admin.html

const body = document.getElementById('bookings-body');
const noBookings = document.getElementById('no-bookings');
const table = document.getElementById('bookings-table');

function render() {
  const bookings = getBookings().sort((a, b) =>
    (a.date + a.time).localeCompare(b.date + b.time)
  );

  body.innerHTML = '';

  if (bookings.length === 0) {
    table.style.display = 'none';
    noBookings.style.display = 'block';
    return;
  }

  table.style.display = 'table';
  noBookings.style.display = 'none';

  bookings.forEach((b) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${b.date}</td>
      <td>${b.time}</td>
      <td>${getServiceName(b.service)}</td>
      <td>${escapeHtml(b.name)}</td>
      <td>${escapeHtml(b.phone)}</td>
      <td>${escapeHtml(b.email)}</td>
      <td>${escapeHtml(b.notes || '')}</td>
      <td><button class="btn danger delete-btn" data-id="${b.id}">Delete</button></td>
    `;
    body.appendChild(tr);
  });

  document.querySelectorAll('.delete-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (confirm('Delete this booking?')) {
        deleteBooking(btn.dataset.id);
        render();
      }
    });
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

document.getElementById('export-btn').addEventListener('click', () => {
  const data = JSON.stringify(getBookings(), null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bookings-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById('clear-btn').addEventListener('click', () => {
  if (confirm('This will permanently delete all bookings in this browser. Continue?')) {
    saveBookings([]);
    render();
  }
});

render();
