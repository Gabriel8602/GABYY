const accounts = {
  admin: { password: "admin123", role: "admin" },
  staff: { password: "staff123", role: "staff" },
  student: { password: "student123", role: "student" }
};

const dashboardPaths = {
  admin: "admin-dashboard.html",
  staff: "staff-dashboard.html",
  student: "student-dashboard.html"
};

const MANAGED_ACCOUNTS_KEY = "campusUsers";

function getManagedAccounts() {
  const savedAccounts = localStorage.getItem(MANAGED_ACCOUNTS_KEY);
  if (!savedAccounts) {
    return [];
  }

  const managedAccounts = JSON.parse(savedAccounts);
  if (!Array.isArray(managedAccounts)) {
    throw new Error("Saved user accounts must be a list.");
  }
  return managedAccounts;
}

function getAccountRecord(username) {
  if (Object.prototype.hasOwnProperty.call(accounts, username)) {
    return { username: username, password: accounts[username].password, role: accounts[username].role, builtIn: true };
  }
  return getManagedAccounts().find(function (account) {
    return account.username === username;
  }) || null;
}

function getAccountRecords() {
  const builtInAccounts = Object.keys(accounts).map(function (username) {
    return getAccountRecord(username);
  });
  return builtInAccounts.concat(getManagedAccounts());
}

function login(username, password) {
  const account = getAccountRecord(username);
  if (!account || account.password !== password) {
    return null;
  }

  const session = { username: username, role: account.role };
  sessionStorage.setItem("session", JSON.stringify(session));
  return session;
}

function getSession() {
  const savedSession = sessionStorage.getItem("session");
  if (!savedSession) {
    return null;
  }

  try {
    const session = JSON.parse(savedSession);
    if (
      session &&
      typeof session.username === "string" &&
      getAccountRecord(session.username) &&
      session.role === getAccountRecord(session.username).role
    ) {
      return session;
    }
  } catch {
    // Treat invalid session data as signed out.
  }

  sessionStorage.removeItem("session");
  return null;
}

function getDashboardPath(role) {
  if (!Object.prototype.hasOwnProperty.call(dashboardPaths, role)) {
    throw new Error("Unknown user role: " + role);
  }

  const dashboardPath = dashboardPaths[role];
  return "dashboard/" + dashboardPath;
}

function requireRole(role) {
  const session = getSession();
  if (!session) {
    window.location.replace("../index.html");
    return false;
  }

  if (session.role !== role) {
    window.location.replace(dashboardPaths[session.role]);
    return false;
  }

  return true;
}

function addManagedAccount(username, password, role) {
  if (!/^[a-zA-Z0-9._-]{3,24}$/.test(username)) {
    throw new Error("Usernames must be 3–24 letters, numbers, dots, underscores, or hyphens.");
  }
  if (!password || password.length < 6) {
    throw new Error("Passwords must contain at least 6 characters.");
  }
  if (!Object.prototype.hasOwnProperty.call(dashboardPaths, role)) {
    throw new Error("Choose a valid user role.");
  }
  if (getAccountRecord(username)) {
    throw new Error("That username is already in use.");
  }

  const managedAccounts = getManagedAccounts();
  managedAccounts.push({ username: username, password: password, role: role });
  localStorage.setItem(MANAGED_ACCOUNTS_KEY, JSON.stringify(managedAccounts));
}

function deleteManagedAccount(username) {
  if (Object.prototype.hasOwnProperty.call(accounts, username)) {
    throw new Error("Built-in demo accounts cannot be deleted.");
  }
  const session = getSession();
  if (session && session.username === username) {
    throw new Error("You cannot remove your own account while signed in.");
  }
  const managedAccounts = getManagedAccounts();
  const remainingAccounts = managedAccounts.filter(function (account) {
    return account.username !== username;
  });
  if (remainingAccounts.length === managedAccounts.length) {
    throw new Error("The selected user account was not found.");
  }
  localStorage.setItem(MANAGED_ACCOUNTS_KEY, JSON.stringify(remainingAccounts));
}

function logout() {
  sessionStorage.removeItem("session");
  window.location.replace("../index.html");
}
