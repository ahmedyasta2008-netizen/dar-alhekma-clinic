(() => {
  const STORAGE_KEY = "amir_clinic_bookings_v1";

  const state = {
    branchFilter: "all",
    activeDoctorId: null,
    activeBranchId: null,
    selectedSlot: null, // { day, time }
    bookings: loadBookings()
  };

  // DOM Elements
  const doctorsGrid = document.getElementById("doctors-grid");
  const branchesGrid = document.getElementById("branches-grid");
  const branchFilterChips = document.getElementById("branch-filter-chips");
  const bookingsCountEl = document.getElementById("bookings-count");

  const doctorModal = document.getElementById("doctor-modal");
  const modalDoctorAvatar = document.getElementById("modal-doctor-avatar");
  const modalDoctorName = document.getElementById("modal-doctor-name");
  const modalDoctorTitle = document.getElementById("modal-doctor-title");
  const modalDoctorBio = document.getElementById("modal-doctor-bio");
  const modalBranchTabs = document.getElementById("modal-branch-tabs");
  const selectedBranchAddress = document.getElementById("selected-branch-address");
  const modalScheduleList = document.getElementById("modal-schedule-list");

  const bookingForm = document.getElementById("booking-form");
  const selectedSlotSummary = document.getElementById("selected-slot-summary");
  const cancelSlotBtn = document.getElementById("cancel-slot-btn");
  const bookingSuccess = document.getElementById("booking-success");
  const bookingTicket = document.getElementById("booking-ticket");
  const newBookingBtn = document.getElementById("new-booking-btn");

  const bookingsModal = document.getElementById("bookings-modal");
  const openBookingsBtn = document.getElementById("open-bookings-btn");
  const myBookingsList = document.getElementById("my-bookings-list");

  function loadBookings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveBookings() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.bookings));
    updateBookingsBadge();
  }

  function updateBookingsBadge() {
    bookingsCountEl.textContent = state.bookings.length;
  }

  function getBranchById(branchId) {
    return CLINIC_DATA.branches.find((b) => b.id === branchId);
  }

  function getDoctorById(doctorId) {
    return CLINIC_DATA.doctors.find((d) => d.id === doctorId);
  }

  function renderDoctorSvg(hasGlasses) {
    // Simple, clean doctor avatar icon (distinguishes glasses vs no glasses)
    const glassesSvg = hasGlasses
      ? `<rect x="7.5" y="9" width="3.8" height="2.6" rx="0.8" fill="none" stroke="currentColor" stroke-width="1.5"/>
         <rect x="12.7" y="9" width="3.8" height="2.6" rx="0.8" fill="none" stroke="currentColor" stroke-width="1.5"/>
         <line x1="11.3" y1="10.2" x2="12.7" y2="10.2" stroke="currentColor" stroke-width="1.5"/>`
      : `<circle cx="9.8" cy="10.2" r="0.8" fill="currentColor"/>
         <circle cx="14.2" cy="10.2" r="0.8" fill="currentColor"/>`;

    return `
      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="10" r="5" stroke="currentColor" stroke-width="1.7"/>
        ${glassesSvg}
        <path d="M5 20c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
      </svg>
    `;
  }

  function renderDoctorAvatar(doc) {
    const fallbackSvg = renderDoctorSvg(doc.hasGlasses);
    if (!doc.image) return fallbackSvg;

    return `
      <img
        src="${doc.image}"
        alt="${doc.name}"
        onerror="this.style.display='none'; this.nextElementSibling.style.display='grid';"
      />
      <span class="avatar-fallback" style="display:none; place-items:center; width:100%; height:100%;">
        ${fallbackSvg}
      </span>
    `;
  }

  function initVideoPlayer() {
    const videos = CLINIC_DATA.educationalVideos || [];
    const player = document.getElementById("edu-video-player");
    const placeholder = document.getElementById("video-placeholder");
    const soundBtn = document.getElementById("sound-toggle-btn");
    const titleEl = document.getElementById("video-title");
    const descEl = document.getElementById("video-desc");
    const playlistEl = document.getElementById("video-playlist");

    if (!player || videos.length === 0) {
      if (placeholder) placeholder.hidden = false;
      if (soundBtn) soundBtn.hidden = true;
      return;
    }

    let currentIndex = 0;

    function loadVideo(index) {
      currentIndex = index;
      const vid = videos[index];
      titleEl.textContent = vid.title;
      descEl.textContent = vid.description || "";
      placeholder.hidden = true;
      soundBtn.hidden = false;
      if (vid.poster) player.poster = vid.poster;
      player.src = vid.src;
      player.muted = true;
      player.play().catch(() => {});
      soundBtn.textContent = "🔇 تشغيل الصوت";
      renderPlaylist();
    }

    function renderPlaylist() {
      if (videos.length <= 1) {
        playlistEl.innerHTML = "";
        return;
      }
      playlistEl.innerHTML = videos
        .map(
          (v, idx) =>
            `<button type="button" class="video-pill ${idx === currentIndex ? "active" : ""}" data-vid-index="${idx}">${idx + 1}. ${v.title}</button>`
        )
        .join("");

      playlistEl.querySelectorAll(".video-pill").forEach((btn) => {
        btn.addEventListener("click", () => loadVideo(Number(btn.dataset.vidIndex)));
      });
    }

    player.addEventListener("ended", () => {
      const nextIndex = (currentIndex + 1) % videos.length;
      loadVideo(nextIndex);
    });

    player.addEventListener("error", () => {
      placeholder.hidden = false;
      soundBtn.hidden = true;
    });

    soundBtn.addEventListener("click", () => {
      player.muted = !player.muted;
      soundBtn.textContent = player.muted ? "🔇 تشغيل الصوت" : "🔊 كتم الصوت";
    });

    loadVideo(0);
  }

  function initHeaderAndStats() {
    document.getElementById("clinic-name").textContent = CLINIC_DATA.clinicName;
    document.getElementById("stat-doctors").textContent = CLINIC_DATA.doctors.length;
    document.getElementById("stat-branches").textContent = CLINIC_DATA.branches.length;
    document.getElementById("footer-copy").textContent = `© 2026 ${CLINIC_DATA.clinicName} — جميع الحقوق محفوظة`;
    updateBookingsBadge();
  }

  function renderBranchFilters() {
    branchFilterChips.innerHTML = CLINIC_DATA.branches
      .map(
        (branch) =>
          `<button type="button" class="filter-chip" data-branch="${branch.id}">${branch.name}</button>`
      )
      .join("");

    document.querySelectorAll(".filter-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll(".filter-chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        state.branchFilter = chip.dataset.branch;
        renderDoctors();
      });
    });
  }

  function renderDoctors() {
    const filtered =
      state.branchFilter === "all"
        ? CLINIC_DATA.doctors
        : CLINIC_DATA.doctors.filter((doc) => doc.branches.includes(state.branchFilter));

    if (filtered.length === 0) {
      doctorsGrid.innerHTML = `<div class="empty-state">لا يوجد أطباء متاحون في هذا الفرع حالياً.</div>`;
      return;
    }

    doctorsGrid.innerHTML = filtered
      .map((doc) => {
        const branchNames = doc.branches
          .map((id) => getBranchById(id)?.name)
          .filter(Boolean)
          .map((name) => `<span class="pill pill-teal">${name}</span>`)
          .join("");

        const allDays = new Set();
        Object.values(doc.schedules).forEach((list) => {
          list.forEach((item) => allDays.add(item.day));
        });

        return `
          <article class="doctor-card">
            <div class="doctor-card-head">
              <div class="doctor-avatar" style="background:${doc.avatarBg}">
                ${renderDoctorAvatar(doc)}
              </div>
              <div>
                <h3 class="doctor-name">${doc.name}</h3>
                <p class="doctor-title">${doc.title}</p>
              </div>
            </div>

            <div class="doctor-meta">
              <div class="meta-row">
                <span class="meta-label">الفروع:</span>
                ${branchNames}
              </div>
              <div class="meta-row">
                <span class="meta-label">أيام التواجد:</span>
                <span>${Array.from(allDays).join(" • ")}</span>
              </div>
            </div>

            <div class="doctor-card-footer">
              <button type="button" class="btn btn-primary open-doctor-btn" data-doctor-id="${doc.id}">
                عرض المواعيد والفروع وحجز موعد
              </button>
            </div>
          </article>
        `;
      })
      .join("");

    document.querySelectorAll(".open-doctor-btn").forEach((btn) => {
      btn.addEventListener("click", () => openDoctorModal(btn.dataset.doctorId));
    });
  }

  function renderBranches() {
    branchesGrid.innerHTML = CLINIC_DATA.branches
      .map((branch) => {
        const docsInBranch = CLINIC_DATA.doctors.filter((d) => d.branches.includes(branch.id));
        const docButtons = docsInBranch
          .map(
            (d) =>
              `<button type="button" class="branch-doc-btn" data-doctor-id="${d.id}" data-branch-id="${branch.id}">${d.name}</button>`
          )
          .join("");

        return `
          <article class="branch-card">
            <h3>${branch.name}</h3>
            <ul class="branch-info-list">
              <li>📍 ${branch.address}</li>
              <li>🕒 ${branch.hours}</li>
              <li>📞 ${branch.phone}</li>
            </ul>
            <div class="branch-doctors">
              <span class="meta-label">الأطباء المتواجدون:</span>
              ${docButtons}
            </div>
          </article>
        `;
      })
      .join("");

    document.querySelectorAll(".branch-doc-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        openDoctorModal(btn.dataset.doctorId, btn.dataset.branchId);
      });
    });
  }

  function openDoctorModal(doctorId, preferredBranchId = null) {
    const doc = getDoctorById(doctorId);
    if (!doc) return;

    state.activeDoctorId = doc.id;
    state.activeBranchId =
      preferredBranchId && doc.branches.includes(preferredBranchId)
        ? preferredBranchId
        : doc.branches[0];
    state.selectedSlot = null;

    modalDoctorAvatar.style.background = doc.avatarBg;
    modalDoctorAvatar.innerHTML = renderDoctorAvatar(doc);
    modalDoctorName.textContent = doc.name;
    modalDoctorTitle.textContent = doc.title;
    modalDoctorBio.textContent = doc.bio;

    bookingForm.hidden = true;
    bookingSuccess.hidden = true;
    bookingForm.reset();

    renderModalBranches(doc);
    renderModalSchedule(doc);

    doctorModal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function renderModalBranches(doc) {
    modalBranchTabs.innerHTML = doc.branches
      .map((branchId) => {
        const branch = getBranchById(branchId);
        const activeClass = branchId === state.activeBranchId ? "active" : "";
        return `<button type="button" class="branch-tab ${activeClass}" data-branch-id="${branchId}">${branch.name}</button>`;
      })
      .join("");

    modalBranchTabs.querySelectorAll(".branch-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        state.activeBranchId = tab.dataset.branchId;
        state.selectedSlot = null;
        bookingForm.hidden = true;
        bookingSuccess.hidden = true;
        renderModalBranches(doc);
        renderModalSchedule(doc);
      });
    });
  }

  function isSlotBooked(doctorId, branchId, day, time) {
    return state.bookings.some(
      (b) =>
        b.doctorId === doctorId &&
        b.branchId === branchId &&
        b.day === day &&
        b.time === time
    );
  }

  function renderModalSchedule(doc) {
    const branch = getBranchById(state.activeBranchId);
    selectedBranchAddress.textContent = branch ? branch.address : "";

    const schedule = doc.schedules[state.activeBranchId] || [];
    if (schedule.length === 0) {
      modalScheduleList.innerHTML = `<div class="empty-state">لا توجد مواعيد مسجلة لهذا الطبيب في هذا الفرع حالياً.</div>`;
      return;
    }

    modalScheduleList.innerHTML = schedule
      .map((dayItem) => {
        const slotsHtml = dayItem.slots
          .map((time) => {
            const booked = isSlotBooked(doc.id, state.activeBranchId, dayItem.day, time);
            const isSelected =
              state.selectedSlot &&
              state.selectedSlot.day === dayItem.day &&
              state.selectedSlot.time === time;
            return `
              <button
                type="button"
                class="slot-btn ${isSelected ? "selected" : ""}"
                data-day="${dayItem.day}"
                data-time="${time}"
                ${booked ? "disabled title='هذا الموعد محجوز بالفعل'" : ""}
              >
                ${time}
              </button>
            `;
          })
          .join("");

        return `
          <div class="schedule-day-card">
            <div class="schedule-day-head">
              <span class="schedule-day-name">${dayItem.day}</span>
              <span class="schedule-time-range">${dayItem.timeRange}</span>
            </div>
            <div class="slots-grid">${slotsHtml}</div>
          </div>
        `;
      })
      .join("");

    modalScheduleList.querySelectorAll(".slot-btn:not(:disabled)").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedSlot = {
          day: btn.dataset.day,
          time: btn.dataset.time
        };
        bookingSuccess.hidden = true;
        bookingForm.hidden = false;

        const branchName = getBranchById(state.activeBranchId)?.name || "";
        selectedSlotSummary.textContent = `الموعد المختار: ${doc.name} — ${branchName} — يوم ${state.selectedSlot.day} الساعة ${state.selectedSlot.time}`;

        renderModalSchedule(doc);
        bookingForm.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    });
  }

  bookingForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!state.activeDoctorId || !state.activeBranchId || !state.selectedSlot) return;

    const patientName = document.getElementById("patient-name").value.trim();
    const patientPhone = document.getElementById("patient-phone").value.trim();
    const patientNotes = document.getElementById("patient-notes").value.trim();

    if (!patientName || !patientPhone) return;

    const doc = getDoctorById(state.activeDoctorId);
    const branch = getBranchById(state.activeBranchId);

    const newBooking = {
      id: "BK-" + Math.floor(100000 + Math.random() * 900000),
      doctorId: doc.id,
      doctorName: doc.name,
      branchId: branch.id,
      branchName: branch.name,
      day: state.selectedSlot.day,
      time: state.selectedSlot.time,
      patientName,
      patientPhone,
      patientNotes,
      createdAt: new Date().toISOString()
    };

    state.bookings.unshift(newBooking);
    saveBookings();

    bookingForm.hidden = true;
    bookingSuccess.hidden = false;
    bookingTicket.innerHTML = `
      <div><strong>رقم الحجز:</strong> ${newBooking.id}</div>
      <div><strong>الطبيب:</strong> ${newBooking.doctorName}</div>
      <div><strong>الفرع:</strong> ${newBooking.branchName}</div>
      <div><strong>الموعد:</strong> يوم ${newBooking.day} — الساعة ${newBooking.time}</div>
      <div><strong>اسم المريض:</strong> ${newBooking.patientName}</div>
      <div><strong>الموبايل:</strong> ${newBooking.patientPhone}</div>
    `;

    state.selectedSlot = null;
    renderModalSchedule(doc);
  });

  cancelSlotBtn.addEventListener("click", () => {
    state.selectedSlot = null;
    bookingForm.hidden = true;
    const doc = getDoctorById(state.activeDoctorId);
    if (doc) renderModalSchedule(doc);
  });

  newBookingBtn.addEventListener("click", () => {
    bookingSuccess.hidden = true;
    bookingForm.reset();
  });

  function renderMyBookings() {
    if (state.bookings.length === 0) {
      myBookingsList.innerHTML = `<div class="empty-state">لا توجد حجوزات مسجلة حتى الآن.</div>`;
      return;
    }

    myBookingsList.innerHTML = state.bookings
      .map(
        (b) => `
        <div class="booking-item">
          <div>
            <h4>${b.doctorName} — ${b.branchName}</h4>
            <p><strong>الموعد:</strong> يوم ${b.day} الساعة ${b.time}</p>
            <p><strong>المريض:</strong> ${b.patientName} (${b.patientPhone})</p>
            <p><strong>رقم الحجز:</strong> ${b.id}</p>
          </div>
          <button type="button" class="btn btn-danger-soft cancel-booking-btn" data-id="${b.id}">إلغاء الحجز</button>
        </div>
      `
      )
      .join("");

    myBookingsList.querySelectorAll(".cancel-booking-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.bookings = state.bookings.filter((b) => b.id !== btn.dataset.id);
        saveBookings();
        renderMyBookings();
      });
    });
  }

  openBookingsBtn.addEventListener("click", () => {
    renderMyBookings();
    bookingsModal.hidden = false;
    document.body.style.overflow = "hidden";
  });

  function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.hidden = true;
    if (doctorModal.hidden && bookingsModal.hidden) {
      document.body.style.overflow = "";
    }
  }

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
  });

  [doctorModal, bookingsModal].forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal(backdrop.id);
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeModal("doctor-modal");
      closeModal("bookings-modal");
    }
  });

  // Boot
  initHeaderAndStats();
  initVideoPlayer();
  renderBranchFilters();
  renderDoctors();
  renderBranches();
})();
