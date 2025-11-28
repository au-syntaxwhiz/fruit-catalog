import { useState } from "react";

export type FruitFormValues = {
  name: string;
  colors: string;
  inSeason: "true" | "false";
};

export const useFruitForm = () => {
  const [formValues, setFormValues] = useState<FruitFormValues>({
    name: "",
    colors: "",
    inSeason: "true",
  });

  const parseColors = (input: string) =>
    input
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);

  const validateForm = () => {
    if (!formValues.name.trim()) {
      return "Name cannot be empty";
    }
    if (parseColors(formValues.colors).length === 0) {
      return "At least one color is required";
    }
    return null;
  };

  const resetForm = () => setFormValues({ name: "", colors: "", inSeason: "true" });

  return { formValues, setFormValues, parseColors, validateForm, resetForm };
};
