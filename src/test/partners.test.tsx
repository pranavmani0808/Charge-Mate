import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const insert = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase", () => ({ supabase: { from: () => ({ insert }) } }));

// The page links to other pages; the form under test needs no router
vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<typeof import("@tanstack/react-router")>()),
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));

import { Route } from "@/routes/partners";

const Page = Route.options.component!;
const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const send = () => fireEvent.click(screen.getByRole("button", { name: "Send enquiry" }));
const fill = () => {
  type(/Your name/, "Meena");
  type(/Email/, "meena@example.com");
  type(/Message/, "We run six sites near Salem.");
};

describe("Partner enquiry form", () => {
  beforeEach(() => insert.mockReset());

  it("explains what is missing and sends nothing", async () => {
    render(<Page />);
    send();
    expect(await screen.findByText("Enter your name.")).toBeInTheDocument();
    expect(screen.getByText("Enter your email address.")).toBeInTheDocument();
    expect(insert).not.toHaveBeenCalled();
  });

  it("saves the chosen topic and confirms", async () => {
    insert.mockResolvedValue({ error: null });
    render(<Page />);
    fireEvent.click(screen.getByLabelText("Charge a fleet"));
    fill();
    send();
    expect(await screen.findByText("Your enquiry was sent")).toBeInTheDocument();
    expect(insert).toHaveBeenCalledWith({
      interest: "fleet",
      name: "Meena",
      company: null,
      email: "meena@example.com",
      phone: null,
      message: "We run six sites near Salem.",
    });
  });

  it("says so and keeps the text when saving fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    insert.mockResolvedValue({ error: { message: "no table" } });
    render(<Page />);
    fill();
    send();
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("was not sent"));
    expect(screen.getByLabelText(/Message/)).toHaveValue("We run six sites near Salem.");
  });
});
