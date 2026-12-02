const ANNOUNCEMENTS_KEY = "campusAnnouncements";
const ABSENCE_REQUESTS_KEY = "campusAbsenceRequests";
const CLASSES_KEY = "campusClasses";
const ATTENDANCE_KEY = "campusAttendance";

function ensurePortalData() {
  if (localStorage.getItem(ANNOUNCEMENTS_KEY) === null) {
    localStorage.setItem(ANNOUNCEMENTS_KEY, JSON.stringify([
      {
        id: "welcome",
        title: "Welcome to Campus Hub",
        body: "Check this dashboard for campus updates and manage your school requests.",
        author: "Admin",
        createdAt: Date.now()
      }
    ]));
  }
  if (localStorage.getItem(ABSENCE_REQUESTS_KEY) === null) {
    localStorage.setItem(ABSENCE_REQUESTS_KEY, JSON.stringify([]));
  }
  if (localStorage.getItem(CLASSES_KEY) === null) {
    localStorage.setItem(CLASSES_KEY, JSON.stringify([
      { id: "class-english", name: "English Composition", days: "Mon / Wed", time: "9:00 AM", instructor: "Ms. Santos" },
      { id: "class-math", name: "Applied Mathematics", days: "Tue / Thu", time: "10:30 AM", instructor: "Mr. Reyes" },
      { id: "class-web", name: "Web Development", days: "Fri", time: "1:00 PM", instructor: "Ms. Cruz" }
    ]));
  }
  if (localStorage.getItem(ATTENDANCE_KEY) === null) {
    localStorage.setItem(ATTENDANCE_KEY, JSON.stringify([]));
  }
}

function readPortalList(key) {
  const raw = localStorage.getItem(key);
  if (raw === null) {
    return [];
  }

  const value = JSON.parse(raw);
  if (!Array.isArray(value)) {
    throw new Error("Stored campus data must be a list.");
  }
  return value;
}

function writePortalList(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function showPortalMessage(id, text, isSuccess) {
  const message = document.getElementById(id);
  if (!message) {
    return;
  }
  message.textContent = text;
  message.classList.toggle("success", Boolean(isSuccess));
}

function reportPortalError(error, messageId) {
  console.error(error);
  showPortalMessage(messageId, "Unable to save or load this information. Please try again.", false);
}

function createEmptyState(text) {
  const empty = document.createElement("p");
  empty.className = "empty-state";
  empty.textContent = text;
  return empty;
}

function createStatusBadge(status) {
  const badge = document.createElement("span");
  badge.className = "status-badge " + status.toLowerCase();
  badge.textContent = status;
  return badge;
}

function renderAnnouncements(targetId, allowDelete) {
  const container = document.getElementById(targetId);
  const announcements = readPortalList(ANNOUNCEMENTS_KEY)
    .sort(function (a, b) { return b.createdAt - a.createdAt; });
  container.replaceChildren();

  if (announcements.length === 0) {
    container.appendChild(createEmptyState("No announcements yet."));
    return;
  }

  announcements.forEach(function (item) {
    const card = document.createElement("article");
    card.className = "announcement";
    const top = document.createElement("div");
    top.className = "announcement-top";
    const content = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = item.title;
    const body = document.createElement("p");
    body.textContent = item.body;
    const meta = document.createElement("small");
    meta.textContent = "Posted by " + item.author + " · " + new Date(item.createdAt).toLocaleString();
    content.append(title, body, meta);
    top.appendChild(content);

    if (allowDelete) {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "button small danger";
      remove.dataset.deleteAnnouncement = item.id;
      remove.textContent = "Delete";
      remove.setAttribute("aria-label", "Delete announcement: " + item.title);
      top.appendChild(remove);
    }

    card.appendChild(top);
    container.appendChild(card);
  });
}

function renderRequests(targetId, role) {
  const container = document.getElementById(targetId);
  const session = getSession();
  let requests = readPortalList(ABSENCE_REQUESTS_KEY);
  if (role === "student") {
    requests = requests.filter(function (request) {
      return request.student === session.username;
    });
  }
  requests.sort(function (a, b) { return b.submittedAt - a.submittedAt; });
  container.replaceChildren();

  if (requests.length === 0) {
    container.appendChild(createEmptyState(
      role === "staff" ? "No absence requests are waiting for review." : "You have not submitted an absence request yet."
    ));
    return;
  }

  requests.forEach(function (request) {
    const card = document.createElement("article");
    card.className = "request-card";
    const top = document.createElement("div");
    top.className = "request-top";
    const details = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = role === "staff" ? request.student : "Absence on " + request.date;
    const meta = document.createElement("p");
    meta.className = "request-meta";
    meta.textContent = "Date: " + request.date + " · Submitted " + new Date(request.submittedAt).toLocaleString();
    const reason = document.createElement("p");
    reason.className = "request-reason";
    reason.textContent = request.reason;
    details.append(title, meta, reason);
    top.append(details, createStatusBadge(request.status));
    card.appendChild(top);

    if (role === "staff" && request.status === "Pending") {
      const actions = document.createElement("div");
      actions.className = "request-actions";
      ["Approved", "Rejected"].forEach(function (status) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "button small" + (status === "Rejected" ? " danger" : "");
        button.dataset.reviewRequest = request.id;
        button.dataset.status = status;
        button.textContent = status === "Approved" ? "Approve" : "Reject";
        actions.appendChild(button);
      });
      card.appendChild(actions);
    }

    container.appendChild(card);
  });
}

function renderAdminRoster() {
  const roster = document.getElementById("account-roster");
  roster.replaceChildren();
  getAccountRecords().forEach(function (account) {
    const item = document.createElement("div");
    item.className = "roster-item";
    const name = document.createElement("span");
    name.className = "roster-name";
    name.textContent = account.username;
    const role = document.createElement("span");
    role.className = "role-pill";
    role.textContent = account.role;
    item.append(name, role);
    if (account.builtIn) {
      const demo = document.createElement("span");
      demo.className = "request-meta";
      demo.textContent = "Demo";
      item.appendChild(demo);
    } else {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "button small danger";
      remove.dataset.deleteUser = account.username;
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", "Remove user " + account.username);
      item.appendChild(remove);
    }
    roster.appendChild(item);
  });
}

function renderClassList(targetId) {
  const container = document.getElementById(targetId);
  const classes = readPortalList(CLASSES_KEY);
  container.replaceChildren();
  if (classes.length === 0) {
    container.appendChild(createEmptyState("No classes have been added."));
    return;
  }

  classes.forEach(function (course) {
    const item = document.createElement("div");
    item.className = "schedule-item";
    const courseInfo = document.createElement("div");
    const name = document.createElement("div");
    name.className = "schedule-course";
    name.textContent = course.name;
    const instructor = document.createElement("div");
    instructor.className = "request-meta";
    instructor.textContent = course.instructor;
    courseInfo.append(name, instructor);
    const time = document.createElement("div");
    time.className = "schedule-meta";
    time.textContent = course.days + " · " + course.time;
    item.append(courseInfo, time);

    if (targetId === "class-list") {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "button small danger";
      remove.dataset.deleteClass = course.id;
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", "Remove class: " + course.name);
      item.appendChild(remove);
    }
    container.appendChild(item);
  });
}

function populateAttendanceOptions() {
  const classSelect = document.getElementById("attendance-class");
  const studentSelect = document.getElementById("attendance-student");
  const selectedClass = classSelect.value;
  const selectedStudent = studentSelect.value;
  classSelect.replaceChildren();
  studentSelect.replaceChildren();

  const classPlaceholder = document.createElement("option");
  classPlaceholder.value = "";
  classPlaceholder.textContent = "Choose a class";
  classSelect.appendChild(classPlaceholder);
  readPortalList(CLASSES_KEY).forEach(function (course) {
    const option = document.createElement("option");
    option.value = course.id;
    option.textContent = course.name;
    classSelect.appendChild(option);
  });
  if (readPortalList(CLASSES_KEY).some(function (course) { return course.id === selectedClass; })) {
    classSelect.value = selectedClass;
  }

  const studentPlaceholder = document.createElement("option");
  studentPlaceholder.value = "";
  studentPlaceholder.textContent = "Choose a student";
  studentSelect.appendChild(studentPlaceholder);
  getAccountRecords().filter(function (account) {
    return account.role === "student";
  }).forEach(function (account) {
    const option = document.createElement("option");
    option.value = account.username;
    option.textContent = account.username;
    studentSelect.appendChild(option);
  });
  if (getAccountRecords().some(function (account) {
    return account.username === selectedStudent && account.role === "student";
  })) {
    studentSelect.value = selectedStudent;
  }
}

function populateClassUpdateOptions() {
  const select = document.getElementById("class-update-class");
  select.replaceChildren();
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Choose a class";
  select.appendChild(placeholder);
  readPortalList(CLASSES_KEY).forEach(function (course) {
    const option = document.createElement("option");
    option.value = course.id;
    option.textContent = course.name;
    select.appendChild(option);
  });
}

function renderAttendance(targetId, role) {
  const container = document.getElementById(targetId);
  const session = getSession();
  let records = readPortalList(ATTENDANCE_KEY);
  if (role === "student") {
    records = records.filter(function (record) {
      return record.student === session.username;
    });
  }
  records.sort(function (a, b) { return b.date.localeCompare(a.date) || b.recordedAt - a.recordedAt; });
  container.replaceChildren();
  if (records.length === 0) {
    container.appendChild(createEmptyState("No attendance has been recorded yet."));
    return;
  }

  records.forEach(function (record) {
    const item = document.createElement("article");
    item.className = "request-card";
    const top = document.createElement("div");
    top.className = "request-top";
    const details = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = record.className;
    const meta = document.createElement("p");
    meta.className = "request-meta";
    meta.textContent = (role === "staff" ? record.student + " · " : "") + record.date +
      " · Recorded by " + record.markedBy;
    details.append(title, meta);
    top.append(details, createStatusBadge(record.status));
    item.appendChild(top);
    container.appendChild(item);
  });
}

function renderPortal(role) {
  renderAnnouncements("announcement-list", role === "admin");
  if (role === "admin") {
    const requests = readPortalList(ABSENCE_REQUESTS_KEY);
    document.getElementById("pending-count").textContent = requests.filter(function (item) {
      return item.status === "Pending";
    }).length;
    document.getElementById("announcement-count").textContent = readPortalList(ANNOUNCEMENTS_KEY).length;
    document.getElementById("account-count").textContent = getAccountRecords().length;
    renderAdminRoster();
    document.getElementById("class-count").textContent = readPortalList(CLASSES_KEY).length;
    renderClassList("class-list");
  } else if (role === "staff") {
    const pending = readPortalList(ABSENCE_REQUESTS_KEY).filter(function (item) {
      return item.status === "Pending";
    });
    document.getElementById("pending-count").textContent = pending.length;
    document.getElementById("class-count").textContent = readPortalList(CLASSES_KEY).length;
    document.getElementById("announcement-count").textContent = readPortalList(ANNOUNCEMENTS_KEY).length;
    renderRequests("request-list", "staff");
    renderAttendance("attendance-list", "staff");
  } else {
    renderRequests("request-list", "student");
    renderClassList("student-schedule");
    renderAttendance("student-attendance", "student");
  }
}

function runPortalAction(action, successMessage, messageId) {
  try {
    action();
    renderPortal(getSession().role);
    if (successMessage) {
      showPortalMessage(messageId || "portal-alert", successMessage, true);
    }
  } catch (error) {
    console.error(error);
    showPortalMessage(messageId || "portal-alert", error.message || "Unable to save this information.", false);
  }
}

function setupAdminDashboard() {
  const form = document.getElementById("announcement-form");
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    const title = document.getElementById("announcement-title").value.trim();
    const body = document.getElementById("announcement-body").value.trim();
    if (!title || !body) {
      showPortalMessage("announcement-message", "Add a title and announcement before publishing.", false);
      return;
    }

    runPortalAction(function () {
      const announcements = readPortalList(ANNOUNCEMENTS_KEY);
      announcements.unshift({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2),
        title: title,
        body: body,
        author: getSession().username,
        createdAt: Date.now()
      });
      writePortalList(ANNOUNCEMENTS_KEY, announcements);
      form.reset();
    }, "Announcement published.", "announcement-message");
  });

  document.getElementById("announcement-list").addEventListener("click", function (event) {
    const button = event.target.closest("[data-delete-announcement]");
    if (!button) {
      return;
    }
    runPortalAction(function () {
      const remaining = readPortalList(ANNOUNCEMENTS_KEY).filter(function (item) {
        return item.id !== button.dataset.deleteAnnouncement;
      });
      writePortalList(ANNOUNCEMENTS_KEY, remaining);
    }, "Announcement deleted.");
  });

  document.getElementById("account-form").addEventListener("submit", function (event) {
    event.preventDefault();
    const username = document.getElementById("new-username").value.trim();
    const password = document.getElementById("new-password").value;
    const role = document.getElementById("new-role").value;
    runPortalAction(function () {
      addManagedAccount(username, password, role);
      event.target.reset();
    }, "Account created. The user can now sign in.", "account-message");
  });

  document.getElementById("account-roster").addEventListener("click", function (event) {
    const button = event.target.closest("[data-delete-user]");
    if (!button) {
      return;
    }
    runPortalAction(function () {
      deleteManagedAccount(button.dataset.deleteUser);
    }, "Account removed.", "account-message");
  });

  document.getElementById("class-form").addEventListener("submit", function (event) {
    event.preventDefault();
    const name = document.getElementById("class-name").value.trim();
    const days = document.getElementById("class-days").value.trim();
    const time = document.getElementById("class-time").value.trim();
    const instructor = document.getElementById("class-instructor").value.trim();
    if (!name || !days || !time || !instructor) {
      showPortalMessage("class-message", "Complete all class details before adding it.", false);
      return;
    }
    runPortalAction(function () {
      const classes = readPortalList(CLASSES_KEY);
      classes.push({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2),
        name: name,
        days: days,
        time: time,
        instructor: instructor
      });
      writePortalList(CLASSES_KEY, classes);
      event.target.reset();
    }, "Class added to the student schedule.", "class-message");
  });

  document.getElementById("class-list").addEventListener("click", function (event) {
    const button = event.target.closest("[data-delete-class]");
    if (!button) {
      return;
    }
    runPortalAction(function () {
      const classes = readPortalList(CLASSES_KEY).filter(function (course) {
        return course.id !== button.dataset.deleteClass;
      });
      writePortalList(CLASSES_KEY, classes);
    }, "Class removed from the student schedule.", "class-message");
  });
}

function setupStaffDashboard() {
  document.getElementById("class-update-form").addEventListener("submit", function (event) {
    event.preventDefault();
    const courseId = document.getElementById("class-update-class").value;
    const body = document.getElementById("class-update-body").value.trim();
    if (!courseId || !body) {
      showPortalMessage("class-update-message", "Choose a class and enter an update.", false);
      return;
    }

    runPortalAction(function () {
      const course = readPortalList(CLASSES_KEY).find(function (item) {
        return item.id === courseId;
      });
      if (!course) {
        throw new Error("That class no longer exists.");
      }
      const announcements = readPortalList(ANNOUNCEMENTS_KEY);
      announcements.unshift({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2),
        title: "Class update: " + course.name,
        body: body,
        author: getSession().username,
        createdAt: Date.now()
      });
      writePortalList(ANNOUNCEMENTS_KEY, announcements);
      event.target.reset();
    }, "Class update published.", "class-update-message");
  });

  document.getElementById("attendance-form").addEventListener("submit", function (event) {
    event.preventDefault();
    const courseId = document.getElementById("attendance-class").value;
    const student = document.getElementById("attendance-student").value;
    const date = document.getElementById("attendance-date").value;
    const status = document.getElementById("attendance-status").value;
    if (!courseId || !student || !date) {
      showPortalMessage("attendance-message", "Choose a class, student, and date.", false);
      return;
    }

    runPortalAction(function () {
      const course = readPortalList(CLASSES_KEY).find(function (item) {
        return item.id === courseId;
      });
      if (!course) {
        throw new Error("That class no longer exists.");
      }
      const records = readPortalList(ATTENDANCE_KEY);
      const existing = records.find(function (record) {
        return record.classId === courseId && record.student === student && record.date === date;
      });
      if (existing) {
        existing.status = status;
        existing.markedBy = getSession().username;
        existing.recordedAt = Date.now();
      } else {
        records.push({
          id: Date.now().toString(36) + Math.random().toString(36).slice(2),
          classId: course.id,
          className: course.name,
          student: student,
          date: date,
          status: status,
          markedBy: getSession().username,
          recordedAt: Date.now()
        });
      }
      writePortalList(ATTENDANCE_KEY, records);
    }, "Attendance saved.", "attendance-message");
  });

  document.getElementById("request-list").addEventListener("click", function (event) {
    const button = event.target.closest("[data-review-request]");
    if (!button) {
      return;
    }
    runPortalAction(function () {
      const requests = readPortalList(ABSENCE_REQUESTS_KEY);
      const request = requests.find(function (item) {
        return item.id === button.dataset.reviewRequest;
      });
      if (!request || request.status !== "Pending") {
        throw new Error("The absence request is no longer pending.");
      }
      request.status = button.dataset.status;
      request.reviewedBy = getSession().username;
      request.reviewedAt = Date.now();
      writePortalList(ABSENCE_REQUESTS_KEY, requests);
    }, "Request " + button.dataset.status.toLowerCase() + ".");
  });
}

function setupStudentDashboard() {
  const form = document.getElementById("absence-form");
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    const date = document.getElementById("absence-date").value;
    const reason = document.getElementById("absence-reason").value.trim();
    if (!date || !reason) {
      showPortalMessage("absence-message", "Choose a date and enter a reason.", false);
      return;
    }

    runPortalAction(function () {
      const requests = readPortalList(ABSENCE_REQUESTS_KEY);
      requests.push({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2),
        student: getSession().username,
        date: date,
        reason: reason,
        status: "Pending",
        submittedAt: Date.now()
      });
      writePortalList(ABSENCE_REQUESTS_KEY, requests);
      form.reset();
    }, "Your absence request was submitted.", "absence-message");
  });
}

function initPortalDashboard(role) {
  const session = getSession();
  document.getElementById("welcome").textContent = "Signed in as " + session.username + ".";

  try {
    ensurePortalData();
    if (role === "admin") {
      setupAdminDashboard();
    } else if (role === "staff") {
      populateAttendanceOptions();
      populateClassUpdateOptions();
      setupStaffDashboard();
    } else if (role === "student") {
      setupStudentDashboard();
    }
    renderPortal(role);
  } catch (error) {
    reportPortalError(error, "portal-alert");
  }

  window.addEventListener("storage", function (event) {
    if (!event.key || event.key === ANNOUNCEMENTS_KEY || event.key === ABSENCE_REQUESTS_KEY ||
        event.key === CLASSES_KEY || event.key === MANAGED_ACCOUNTS_KEY || event.key === ATTENDANCE_KEY) {
      try {
        if (role === "staff" && (event.key === CLASSES_KEY || event.key === MANAGED_ACCOUNTS_KEY)) {
          populateAttendanceOptions();
          populateClassUpdateOptions();
        }
        renderPortal(role);
      } catch (error) {
        reportPortalError(error, "portal-alert");
      }
    }
  });
}
