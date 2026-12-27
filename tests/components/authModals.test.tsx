import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import LoginModal from "@/app/components/modals/LoginModal";
import RegisterModal from "@/app/components/modals/RegisterModal";
import useLoginModal from "@/app/hooks/useLoginModal";
import useRegisterModal from "@/app/hooks/useRegisterModal";
import { routerMock } from "../helpers/mocks";

const signIn = vi.hoisted(() => vi.fn());
vi.mock("next-auth/react", () => ({ signIn, signOut: vi.fn() }));

vi.mock("axios", () => ({ default: { post: vi.fn() } }));

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("react-hot-toast", () => ({ toast, default: toast }));

const mockedAxios = vi.mocked(axios);

beforeEach(() => {
  useLoginModal.setState({ isOpen: false });
  useRegisterModal.setState({ isOpen: false });
  signIn.mockReset();
  mockedAxios.post.mockReset();
  toast.success.mockReset();
  toast.error.mockReset();
});

const LABELS = { email: "Email address", name: "Name", password: "Password" };

async function fill(id: keyof typeof LABELS, value: string) {
  await userEvent.type(screen.getByLabelText(LABELS[id]), value);
}

const submit = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

const doorStatus = () =>
  document.querySelector<HTMLElement>("[data-status]")?.dataset.status;

const preferReducedMotion = () =>
  vi
    .spyOn(window, "matchMedia")
    .mockReturnValue({ matches: true } as MediaQueryList);

describe("LoginModal", () => {
  beforeEach(() => {
    useLoginModal.setState({ isOpen: true });
  });

  it("stays hidden while its store is closed", () => {
    useLoginModal.setState({ isOpen: false });
    const { container } = render(<LoginModal />);

    expect(container).toBeEmptyDOMElement();
  });

  it("signs the user in, opens the door and closes", async () => {
    signIn.mockResolvedValue({ ok: true });
    render(<LoginModal />);

    await fill("email", "ada@example.com");
    await fill("password", "secret");
    await submit("Log in");

    await waitFor(() => {
      expect(signIn).toHaveBeenCalledWith("credentials", {
        email: "ada@example.com",
        password: "secret",
        redirect: false,
      });
    });
    expect(toast.success).toHaveBeenCalledWith("Logged in successfully");
    expect(routerMock.refresh).toHaveBeenCalled();

    // The dialog stays for as long as it takes to walk through the door.
    expect(doorStatus()).toBe("open");
    expect(useLoginModal.getState().isOpen).toBe(true);
    await waitFor(
      () => expect(useLoginModal.getState().isOpen).toBe(false),
      { timeout: 3000 },
    );
  });

  it("closes right away for those who prefer less motion", async () => {
    preferReducedMotion();
    signIn.mockResolvedValue({ ok: true });
    render(<LoginModal />);

    await fill("email", "ada@example.com");
    await fill("password", "secret");
    await submit("Log in");

    await waitFor(
      () => expect(useLoginModal.getState().isOpen).toBe(false),
      { timeout: 500 },
    );
  });

  it("forgets the credentials once used", async () => {
    preferReducedMotion();
    signIn.mockResolvedValue({ ok: true });
    render(<LoginModal />);

    await fill("email", "ada@example.com");
    await fill("password", "secret");
    await submit("Log in");
    await waitFor(() => {
      expect(useLoginModal.getState().isOpen).toBe(false);
    });
    act(() => useLoginModal.getState().onOpen());

    expect(screen.getByLabelText("Password")).toHaveValue("");
    expect(doorStatus()).toBe("closed");
  });

  it("submits on Enter and holds everything until the answer", async () => {
    let answer: (response: { ok: boolean }) => void = () => {};
    signIn.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    render(<LoginModal />);

    await fill("email", "ada@example.com");
    await fill("password", "secret{Enter}");

    await waitFor(() => expect(doorStatus()).toBe("knocking"));
    screen
      .getAllByRole("button")
      .forEach((button) => expect(button).toBeDisabled());
    expect(screen.getByLabelText("Email address")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Logging in…" })).toBeVisible();
    expect(toast.success).not.toHaveBeenCalled();

    await act(async () => answer({ ok: false }));
    expect(doorStatus()).toBe("refused");
    expect(screen.getByRole("button", { name: "Log in" })).toBeEnabled();
  });

  it("points out what is missing", async () => {
    render(<LoginModal />);

    await submit("Log in");

    expect(await screen.findAllByText("Required")).toHaveLength(2);
    expect(screen.getByLabelText("Email address")).toBeInvalid();
    expect(signIn).not.toHaveBeenCalled();
  });

  it("is announced as a dialog and takes the focus", () => {
    render(<LoginModal />);

    expect(screen.getByRole("dialog", { name: "Welcome back" })).toHaveFocus();
  });

  it("closes from its close button", async () => {
    render(<LoginModal />);

    await submit("Close");

    await waitFor(() => {
      expect(useLoginModal.getState().isOpen).toBe(false);
    });
  });

  it("surfaces a rejected sign in", async () => {
    signIn.mockResolvedValue({ ok: false, error: "Invalid credentials" });
    render(<LoginModal />);

    await fill("email", "ada@example.com");
    await fill("password", "wrong");
    await submit("Log in");

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Invalid credentials");
    });
    expect(doorStatus()).toBe("refused");
    expect(screen.getByLabelText("Password")).toHaveFocus();
    expect(useLoginModal.getState().isOpen).toBe(true);
  });

  it("recovers when the server cannot be reached", async () => {
    signIn.mockRejectedValue(new TypeError("Failed to fetch"));
    render(<LoginModal />);

    await fill("email", "ada@example.com");
    await fill("password", "secret");
    await submit("Log in");

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "Something went wrong, please try again later",
      );
    });
    expect(doorStatus()).toBe("refused");
  });

  it.each([
    ["Google", "google"],
    ["GitHub", "github"],
  ])("offers to continue with %s", async (name, provider) => {
    render(<LoginModal />);

    await submit(`Continue with ${name}`);

    expect(signIn).toHaveBeenCalledWith(provider);
  });

  it("shows which bell is ringing until the provider's page takes over", async () => {
    render(<LoginModal />);
    const bell = screen.getByRole("button", { name: "Continue with Google" });

    await userEvent.click(bell);

    expect(bell).toHaveAttribute("aria-busy", "true");
    expect(
      screen.getByRole("button", { name: "Continue with GitHub" }),
    ).toHaveAttribute("aria-busy", "false");
    screen
      .getAllByRole("button")
      .forEach((button) => expect(button).toBeDisabled());
    // The form is not what is being waited for.
    expect(screen.getByRole("button", { name: "Log in" })).toBeInTheDocument();
  });

  it("can be used again after coming back from the provider", async () => {
    render(<LoginModal />);
    const bell = screen.getByRole("button", { name: "Continue with Google" });
    await userEvent.click(bell);

    fireEvent(window, new Event("pageshow"));

    expect(bell).toBeEnabled();
    expect(bell).toHaveAttribute("aria-busy", "false");
  });

  it("recovers when the provider cannot be reached", async () => {
    signIn.mockRejectedValue(new TypeError("Failed to fetch"));
    render(<LoginModal />);
    const bell = screen.getByRole("button", { name: "Continue with Google" });

    await userEvent.click(bell);

    expect(toast.error).toHaveBeenCalledWith(
      "Something went wrong, please try again later",
    );
    expect(bell).toBeEnabled();
  });

  it("hands over to the register modal", async () => {
    render(<LoginModal />);

    await userEvent.click(screen.getByText("Create an account"));

    expect(useLoginModal.getState().isOpen).toBe(false);
    expect(useRegisterModal.getState().isOpen).toBe(true);
  });
});

describe("RegisterModal", () => {
  beforeEach(() => {
    useRegisterModal.setState({ isOpen: true });
  });

  it("registers the account and opens the login modal", async () => {
    mockedAxios.post.mockResolvedValue({ data: {} });
    render(<RegisterModal />);

    await fill("email", "ada@example.com");
    await fill("name", "Ada");
    await fill("password", "secret");
    await submit("Create account");

    await waitFor(() => {
      expect(mockedAxios.post).toHaveBeenCalledWith("/api/register", {
        email: "ada@example.com",
        name: "Ada",
        password: "secret",
      });
    });
    expect(toast.success).toHaveBeenCalledWith("Account created successfully");
    expect(useRegisterModal.getState().isOpen).toBe(false);
    expect(useLoginModal.getState().isOpen).toBe(true);
  });

  it("says that the account is being created", async () => {
    mockedAxios.post.mockReturnValue(new Promise(() => {}));
    render(<RegisterModal />);

    await fill("email", "ada@example.com");
    await fill("name", "Ada");
    await fill("password", "secret");
    await submit("Create account");

    expect(
      await screen.findByRole("button", { name: "Creating account…" }),
    ).toBeDisabled();
  });

  it("reports a failed registration", async () => {
    mockedAxios.post.mockRejectedValue(new Error("nope"));
    render(<RegisterModal />);

    await fill("email", "ada@example.com");
    await fill("name", "Ada");
    await fill("password", "secret");
    await submit("Create account");

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "Something went wrong, please try again later",
      );
    });
    expect(screen.getByLabelText("Email address")).toHaveFocus();
    expect(useRegisterModal.getState().isOpen).toBe(true);
  });

  it("hides the password while it is typed", () => {
    render(<RegisterModal />);

    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "type",
      "password",
    );
  });

  it.each([
    ["Google", "google"],
    ["GitHub", "github"],
  ])("offers to continue with %s", async (name, provider) => {
    render(<RegisterModal />);

    await submit(`Continue with ${name}`);

    expect(signIn).toHaveBeenCalledWith(provider);
  });

  it("hands over to the login modal", async () => {
    render(<RegisterModal />);

    await userEvent.click(screen.getByText("Log in"));

    expect(useRegisterModal.getState().isOpen).toBe(false);
    expect(useLoginModal.getState().isOpen).toBe(true);
  });
});
