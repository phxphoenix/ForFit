// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthFormCard } from "@/features/auth/components/AuthFormCard";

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
  });

  it("renders Polish login labels, >=16px inputs, >=44px controls, and 1-tap Demo button", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        data: { user: { id: "demo-1", email: "demo@forfit.app" } },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<AuthFormCard mode="login" />);

    const emailInput = screen.getByLabelText("Adres e-mail");
    const passwordInput = screen.getByLabelText("Hasło");
    const submitBtn = screen.getByRole("button", { name: "Zaloguj się" });
    const demoBtn = screen.getByRole("button", { name: /Wypróbuj konto Demo/i });

    expect(emailInput.className).toContain("text-base");
    expect(passwordInput.className).toContain("text-base");
    expect(submitBtn.className).toContain("min-h-11");
    expect(demoBtn.className).toContain("min-h-11");

    await user.click(demoBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/auth/demo", { method: "POST" });
      expect(pushMock).toHaveBeenCalledWith("/");
    });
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

    await user.type(screen.getByLabelText("Imię lub pseudonim"), "Ania");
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
});
