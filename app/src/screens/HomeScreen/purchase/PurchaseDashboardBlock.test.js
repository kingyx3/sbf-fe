import React, { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import PurchaseDashboardBlock from "./PurchaseDashboardBlock";
import { deriveSalesOffers } from "../../../hooks/salesModel";

const [currentCode, futureCode] = ["Feb2027", "Feb2028"];
const prices = { single: 2000, bundle: 2490, unlimited: 4990 };

const PurchaseHarness = ({ availableDashboards, onCheckout }) => {
  const [selectedPurchase, setSelectedPurchase] = useState([]);

  return (
    <PurchaseDashboardBlock
      availableDashboards={availableDashboards}
      offers={deriveSalesOffers(availableDashboards, null, prices)}
      selectedPurchase={selectedPurchase}
      setSelectedPurchase={setSelectedPurchase}
      handleCheckout={() => onCheckout(selectedPurchase.map(d => d.name))}
      paymentLoading={false}
    />
  );
};

describe("PurchaseDashboardBlock", () => {
  test("only the complete approved bundle can be selected", () => {
    const onCheckout = jest.fn();
    render(<PurchaseHarness availableDashboards={[
      { name: futureCode, preOrder: true }, { name: currentCode, preOrder: false },
    ]} onCheckout={onCheckout} />);
    fireEvent.click(screen.getByText("Bundle"));
    const checkout = screen.getByRole("button", { name: /Buy Bundle/ });
    expect(checkout).toBeEnabled();
    fireEvent.click(checkout);
    expect(onCheckout).toHaveBeenCalledWith([currentCode, futureCode]);
  });
  test("missing future exercise hides bundle", () => {
    render(<PurchaseHarness availableDashboards={[{ name: currentCode, preOrder: false }]} onCheckout={jest.fn()} />);
    expect(screen.queryByText("Bundle")).not.toBeInTheDocument();
  });
  test("empty catalogue has no checkout", () => {
    render(<PurchaseHarness availableDashboards={[]} onCheckout={jest.fn()} />);
    expect(screen.getByText(/Current offers are unavailable/)).toBeInTheDocument();
  });

  test("can switch from bundle to single and unlimited without retaining bundle codes", () => {
    const onCheckout = jest.fn();
    render(
      <PurchaseHarness
        availableDashboards={[{ name: currentCode, preOrder: false }, { name: futureCode, preOrder: true }]}
        onCheckout={onCheckout}
      />
    );

    fireEvent.click(screen.getByText("Bundle"));
    expect(screen.getByRole("button", { name: /Buy Bundle/ })).toBeEnabled();

    fireEvent.click(screen.getByText("Single"));
    fireEvent.click(screen.getByRole("button", { name: /Buy .*Save/ }));
    expect(onCheckout).toHaveBeenLastCalledWith([currentCode]);

    fireEvent.click(screen.getByText("Unlimited"));
    fireEvent.click(screen.getByRole("button", { name: /Get Lifetime Access/ }));
    expect(onCheckout).toHaveBeenLastCalledWith(["Unlimited"]);
  });
});

