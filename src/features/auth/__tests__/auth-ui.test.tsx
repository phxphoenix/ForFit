// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthFormCard } from "@/features/auth/components/AuthFormCard";
import { LocaleProvider } from "@/lib/i18n";

const pushMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
}));

describe("AuthFormCard UI", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    pushMock.mockReset();
    refreshMock.mockReset();
    document.documentElement.lang = "";
  });

  it("renders Forma i Światło split layout, Polish login controls, >=16px inputs, >=44px targets, and 1-tap Demo button", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        data: { user: { id: "demo-1", email: "demo@forfit.app" } },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<AuthFormCard mode="login" />);

    const heroImg = screen.getByRole("img", {
      name: /Rzeźba schodkowa z trawertynu i mosiądzu/i,
    });
    expect(heroImg.getAttribute("src")).toContain(
      "/assets/generated/forma-scarpa-artifacts.jpg"
    );

    const shellSection = container.querySelector("section");
    expect(shellSection?.className).toContain("lg:grid-cols-[1.05fr_1fr]");

    const emailInput = screen.getByLabelText("Adres e-mail");
    const passwordInput = screen.getByLabelText("Hasło");
    const submitBtn = screen.getByRole("button", { name: "Zaloguj się" });
    const demoBtn = screen.getByRole("button", { name: /Wypróbuj konto Demo/i });
    const registerLink = screen.getByRole("link", { name: /Rejestracja/i });
    const loginLink = screen.getByRole("link", { name: /Logowanie/i });

    expect(emailInput.className).toContain("text-base");
    expect(passwordInput.className).toContain("text-base");
    expect(submitBtn.className).toContain("min-h-11");
    expect(submitBtn.className).toContain("bg-primary");
    expect(submitBtn.className).toContain("text-primary-fg");
    expect(demoBtn.className).toContain("min-h-11");
    expect(registerLink.className).toContain("min-h-11");
    expect(loginLink.className).toContain("min-h-11");

    const strippedOutlineClass = ["outline", "none"].join("-");
    for (const el of [
      emailInput,
      passwordInput,
      submitBtn,
      demoBtn,
      registerLink,
      loginLink,
    ]) {
      expect(el.className).not.toContain(strippedOutlineClass);
      expect(el.className).toContain("focus-visible:outline");
    }

    await user.click(demoBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/auth/demo", { method: "POST" });
      expect(pushMock).toHaveBeenCalledWith("/");
    });
  });

  it("submits login credentials to /api/auth/login and renders role=alert on failure", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({
        ok: false,
        code: "INVALID_CREDENTIALS",
        message: "Nieprawidłowy e-mail lub hasło.",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<AuthFormCard mode="login" />);

    await user.type(screen.getByLabelText("Adres e-mail"), "anna@pawilon.example.com");
    await user.type(screen.getByLabelText("Hasło"), "Haslo1234!");
    await user.click(screen.getByRole("button", { name: "Zaloguj się" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "anna@pawilon.example.com",
          password: "Haslo1234!",
        }),
      });
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Nieprawidłowy e-mail lub hasło."
    );
  });

  it("displays Polish validation errors returned by register API", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Sprawdź poprawność wprowadzonych danych.",
        fieldErrors: {
          password: ["Hasło musi mieć co najmniej 8 znaków."],
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<AuthFormCard mode="register" />);

    const strippedOutlineClass = ["outline", "none"].join("-");
    const displayNameInput = screen.getByLabelText("Imię lub pseudonim");
    expect(displayNameInput.className).toContain("text-base");
    expect(displayNameInput.className).not.toContain(strippedOutlineClass);
    expect(displayNameInput.className).toContain("focus-visible:outline");

    await user.type(displayNameInput, "Ania");
    await user.type(screen.getByLabelText("Adres e-mail"), "ania@example.com");
    await user.type(screen.getByLabelText("Hasło"), "123");
    await user.click(screen.getByRole("button", { name: "Utwórz konto" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Sprawdź poprawność wprowadzonych danych."
    );
    expect(
      screen.getByText("Hasło musi mieć co najmniej 8 znaków.")
    ).toBeInTheDocument();
  });

  it("switches /login copy between PL and EN via discreet PL/EN toggle calling POST /api/locale", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, data: { locale: "en" } }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <LocaleProvider initialLocale="pl">
        <AuthFormCard mode="login" />
      </LocaleProvider>
    );

    const plBtn = screen.getByRole("button", { name: "PL" });
    const enBtn = screen.getByRole("button", { name: "EN" });

    expect(plBtn).toHaveAttribute("aria-pressed", "true");
    expect(enBtn).toHaveAttribute("aria-pressed", "false");
    expect(enBtn.className).toContain("min-h-11");
    expect(enBtn.className).toContain("min-w-11");
    expect(enBtn.className).toContain("focus-visible:outline");

    await user.click(enBtn);

    expect(document.documentElement.lang).toBe("en");
    expect(enBtn).toHaveAttribute("aria-pressed", "true");
    expect(plBtn).toHaveAttribute("aria-pressed", "false");
    expect(
      screen.getByRole("heading", { name: "Step into your rhythm" })
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Try Demo account/i })
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/locale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: "en" }),
      });
      expect(refreshMock).toHaveBeenCalled();
    });

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ ok: true, data: { locale: "pl" } }),
    });

    await user.click(plBtn);

    expect(document.documentElement.lang).toBe("pl");
    expect(
      screen.getByRole("heading", { name: "Wejdź do swojego rytmu" })
    ).toBeInTheDocument();
  });

  it("rolls back locale and shows alert if POST /api/locale fails", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({
        ok: false,
        code: "INTERNAL_ERROR",
        message: "Nie udało się zapisać języka.",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <LocaleProvider initialLocale="pl">
        <AuthFormCard mode="register" />
      </LocaleProvider>
    );

    await user.click(screen.getByRole("button", { name: "EN" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Nie udało się zapisać języka."
    );
    expect(document.documentElement.lang).toBe("pl");
    expect(screen.getByRole("button", { name: "PL" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(
      screen.getByRole("heading", { name: "Rozpocznij swój rytm" })
    ).toBeInTheDocument();
  });

  it("renders /register completely in English when initialLocale is en", () => {
    render(
      <LocaleProvider initialLocale="en">
        <AuthFormCard mode="register" />
      </LocaleProvider>
    );

    expect(
      screen.getByRole("heading", { name: "Begin your rhythm" })
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Name or nickname")).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Create account" })
    ).toBeInTheDocument();
  });
});
