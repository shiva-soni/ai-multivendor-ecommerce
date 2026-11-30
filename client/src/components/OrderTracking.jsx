
const steps = [
  { value: "pending", label: "Order Placed" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
];

export default function OrderTracking({ status }) {
  const currentStatus = (status || "pending").toLowerCase();

  if (currentStatus === "cancelled") {
    return (
      <div className="order-tracking cancelled-tracking">
        <h4>Order Tracking</h4>
        <p className="cancelled-order-message">
          ✕ This order has been cancelled.
        </p>
      </div>
    );
  }

  const currentIndex = steps.findIndex(
    (step) => step.value === currentStatus
  );

  return (
    <div className="order-tracking">
      <h4>Order Tracking</h4>

      <div className="tracking-steps">
        {steps.map((step, index) => {
          const completed = currentIndex >= 0 && index <= currentIndex;
          const active = index === currentIndex;

          return (
            <div
              className={`tracking-step ${completed ? "completed" : ""} ${
                active ? "active" : ""
              }`}
              key={step.value}
            >
              <div className="tracking-marker">
                {completed ? "✓" : index + 1}
              </div>
              <span>{step.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
