import { createContext, type ReactNode, useContext, useMemo } from "react";

export interface UiLabels {
    closeModal: string;
    increment: string;
    decrement: string;
    showPassword: string;
    selectPlaceholder: string;
    previousMonth: string;
    nextMonth: string;
    previousYear: string;
    nextYear: string;
    previousYears: string;
    nextYears: string;
    chooseDate: string;
    chooseTime: string;
    hours: string;
    minutes: string;
    dayPeriod: string;
    done: string;
}

export const defaultUiLabels: UiLabels = {
    closeModal: "Close modal",
    increment: "Increment",
    decrement: "Decrement",
    showPassword: "Show password",
    selectPlaceholder: "Select an option",
    previousMonth: "Previous month",
    nextMonth: "Next month",
    previousYear: "Previous year",
    nextYear: "Next year",
    previousYears: "Previous years",
    nextYears: "Next years",
    chooseDate: "Choose date",
    chooseTime: "Choose time",
    hours: "Hours",
    minutes: "Minutes",
    dayPeriod: "AM/PM",
    done: "Done",
};

const UiLabelsContext = createContext<UiLabels>(defaultUiLabels);
const UiLocaleContext = createContext<string | undefined>(undefined);

export const UiLabelsProvider = ({
    labels,
    locale,
    children,
}: {
    labels: Partial<UiLabels>;
    locale?: string;
    children: ReactNode;
}) => {
    const mergedLabels = useMemo(
        () => ({ ...defaultUiLabels, ...labels }),
        [labels],
    );

    return (
        <UiLabelsContext.Provider value={mergedLabels}>
            <UiLocaleContext.Provider value={locale}>
                {children}
            </UiLocaleContext.Provider>
        </UiLabelsContext.Provider>
    );
};

export const useUiLabels = () => useContext(UiLabelsContext);

export const useUiLocale = () => useContext(UiLocaleContext);
