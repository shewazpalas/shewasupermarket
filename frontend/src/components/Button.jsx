const Button = ({
  children,
  onClick,
  type = "button",
  variant = "primary",
  disabled = false,
  btn,
  style = {},
}) => {
  const baseStyle = {
    padding: "10px 16px",
    borderRadius: "8px",
    border: "none",
    fontWeight: "600",
    fontSize: "14px",
    cursor: disabled ? "not-allowed" : "pointer",
    transition: "all 0.2s ease",
    opacity: disabled ? 0.7 : 1,
    display: "inline-flex",
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    ...style,
  };

  const variantStyles = {
    primary: {
      backgroundColor: "#2563eb",
      color: "#ffffff",
    },
    success: {
      backgroundColor: "#10b981",
      color: "#ffffff",
    },
    secondary: {
      backgroundColor: "#f1f5f9",
      color: "#334155",
      border: "1px solid #cbd5e1",
    },
    danger: {
      backgroundColor: "#ef4444",
      color: "#ffffff",
    },
  };

  const selectedVariant = variantStyles[variant] || variantStyles.primary;

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{ ...baseStyle, ...selectedVariant }}
    >
      {children}
    </button>
  );
};

export default Button;
