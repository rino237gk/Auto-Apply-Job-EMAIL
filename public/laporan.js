const monthPicker = $("#monthPicker");
const companyList = $("#companyList");
let allTotal = 0;

function entryRow(entry) {
  const block = el("div", "entry-block");
  const row = el("div", "entry-row");
  const main = el("div", "entry-main");
  main.appendChild(el("div", "entry-title", entry.position || "-"));
  main.appendChild(el("div", "entry-sub", formatDate(entry.date) + " · " + entry.to));
  if (entry.cc) main.appendChild(el("div", "entry-sub", "CC: " + entry.cc));
  main.appendChild(el("div", "entry-sub", "Subject: " + entry.subject));

  const preview = el("div", "letter-preview hidden");
  preview.style.margin = "0 0 14px";
  preview.style.maxHeight = "260px";
  preview.textContent = entry.body || "";

  const actions = el("div", "");
  actions.style.display = "flex";
  actions.style.gap = "6px";

  const viewBtn = el("button", "btn btn-ghost btn-sm", "Lihat");
  const delBtn = el("button", "btn btn-danger btn-sm", "Hapus");

  viewBtn.addEventListener("click", () => {
    show(preview, preview.classList.contains("hidden"));
    viewBtn.textContent = preview.classList.contains("hidden") ? "Lihat" : "Tutup";
  });

  delBtn.addEventListener("click", async () => {
    if (!confirm("Hapus catatan lamaran ke " + entry.company + " ini?")) return;
    try {
      await api("/api/applications/" + entry.id, { method: "DELETE" });
      loadReport(monthPicker.value);
    } catch (err) {
      alert(err.message);
    }
  });

  actions.appendChild(viewBtn);
  actions.appendChild(delBtn);
  row.appendChild(main);
  row.appendChild(actions);
  block.appendChild(row);
  block.appendChild(preview);
  return block;
}

function companyItem(group) {
  const item = el("div", "company-item");
  const summary = el("div", "company-summary");
  const info = el("div", "");
  info.style.flex = "1";
  info.style.minWidth = "0";
  info.appendChild(el("div", "company-name", group.company));
  const positions = group.positions.join(", ") || "-";
  info.appendChild(el("div", "company-sub", positions));

  const badge = el("span", "badge", group.count + " lamaran");
  const chevron = el("span", "small muted", "▾");

  summary.appendChild(info);
  summary.appendChild(badge);
  summary.appendChild(chevron);

  const entries = el("div", "company-entries hidden");
  for (const entry of group.entries) entries.appendChild(entryRow(entry));

  summary.addEventListener("click", () => {
    const opening = entries.classList.contains("hidden");
    show(entries, opening);
    chevron.textContent = opening ? "▴" : "▾";
  });

  item.appendChild(summary);
  item.appendChild(entries);
  return item;
}

async function loadReport(month) {
  const alertBox = $("#reportAlert");
  show(alertBox, false);
  try {
    const query = month ? "?month=" + encodeURIComponent(month) : "";
    const data = await api("/api/report" + query);
    const apps = await api("/api/applications");
    allTotal = apps.applications.length;

    if (monthPicker.value !== data.month) monthPicker.value = data.month;
    $("#monthNote").textContent = formatMonth(data.month);
    $("#statTotal").textContent = data.total;
    $("#statCompany").textContent = data.companyCount;
    $("#statAll").textContent = allTotal;

    companyList.innerHTML = "";
    if (!data.companies.length) {
      const empty = el("div", "empty");
      empty.innerHTML = "Belum ada lamaran tercatat di bulan ini.<br>Lamaran yang dikirim lewat halaman Tulis Lamaran akan muncul di sini.";
      companyList.appendChild(empty);
      $("#listSub").textContent = "Belum ada data.";
      return;
    }
    $("#listSub").textContent =
      data.companies.length + " perusahaan, " + data.total + " lamaran. Klik nama perusahaan untuk melihat detail.";
    for (const group of data.companies) companyList.appendChild(companyItem(group));
  } catch (err) {
    alertBox.textContent = err.message;
    show(alertBox);
  }
}

monthPicker.addEventListener("change", () => loadReport(monthPicker.value));
loadReport();


