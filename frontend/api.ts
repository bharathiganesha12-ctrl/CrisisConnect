const BASE_URL = "http://127.0.0.1:5000";

// LOGIN
export const loginUser = async (email: string, password: string) => {
  const res = await fetch(`${BASE_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return res.json();
};

// REGISTER
export const registerUser = async (name: string, email: string, password: string) => {
  const res = await fetch(`${BASE_URL}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password }),
  });
  return res.json();
};

// PREDICT (with token)
export const predict = async (data: Record<string, number | string>, token: string) => {
  const res = await fetch(`${BASE_URL}/predict`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": token
    },
    body: JSON.stringify(data),
  });
  return res.json();
};

// HISTORY (with token)
export const getHistory = async (token: string) => {
  const res = await fetch(`${BASE_URL}/history`, {
    headers: { "Authorization": token },
  });
  return res.json();
};
