import React, { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import PurchaseDashboardBlock from "./PurchaseDashboardBlock";
import { envVars } from "../../../config/envConfig";

const [currentCode, futureCode] = envVars.bundleDashboardOption;

const PurchaseHarness = ({ availableDashboards, onCheckout }) => {
  const [selectedPurchase, setSelectedPurchase] = useState([]);

  return (
    <PurchaseDashboardBlock
      availableDashboards={availableDashboards}
      selectedPurchase={selectedPurchase}
      setSelectedPurchase={setSelectedPurchase}
      handleCheckout={() => onCheckout(selectedPurchase.map(d => d.name))}
      paymentLoading={false}
    />
  );
};

describe("PurchaseDashboardBlock", () => {
  test.each([
    {
      label: "future exercise missing from catalog",
      dashboards: [{ name: currentCode, preOrder: false }],
    },
    {
      label: "empty catalog",
      dashboards: [],
    },
    {
      label: "complete catalog in reverse order",
      dashboards: [
        { name: futureCode, preOrder: true },
        { name: currentCode, preOrder: false },
      ],
    },
  ])("selects and checks out the full bundle with $label", ({ dashboards }) => {
    const onCheckout = jest.fn();
    render(<PurchaseHarness availableDashboards={dashboards} onCheckout={onCheckout} />);

    fireEvent.click(screen.getByText("Bundle"));
    const checkout = screen.getByRole("button", { name: /Buy Bundle/ });
    expect(checkout).toBeEnabled();
    fireEvent.click(checkout);

    expect(onCheckout).toHaveBeenCalledWith([currentCode, futureCode]);
  });

  test("can switch from bundle to single and unlimited without retaining bundle codes", () => {
    const onCheckout = jest.fn();
    render(
      <PurchaseHarness
        availableDashboards={[{ name: currentCode, preOrder: false }]}
        onCheckout={onCheckout}
      />
    );

    fireEvent.click(screen.getByText("Bundle"));
    expect(screen.getByRole("button", { name: /Buy Bundle/ })).toBeEnabled();

    fireEvent.click(screen.getByText("Single"));
    fireEvent.click(screen.getByRole("button", { name: /Buy .*Save/ }));
    expect(onCheckout).toHaveBeenLastCalledWith(envVars.singleDashboardOption);

    fireEvent.click(screen.getByText("Unlimited"));
    fireEvent.click(screen.getByRole("button", { name: /Get Lifetime Access/ }));
    expect(onCheckout).toHaveBeenLastCalledWith(["Unlimited"]);
  });
});
