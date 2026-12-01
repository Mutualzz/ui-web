import type { DateTimeType } from "../Calendar/Calendar.types";
import type { InputColorProps } from "../InputColor/InputColor.types";
import type { InputDateTimeProps } from "../InputDateTime/InputDateTime.types";
import type { InputNumberProps } from "../InputNumber/InputNumber.types";
import type { InputPasswordProps } from "../InputPassword/InputPassword.types";
import type { InputRootProps } from "../InputRoot/InputRoot.types";

export type InputProps =
    | ({ type?: "color" } & InputColorProps)
    | ({ type?: "password" } & InputPasswordProps)
    | ({ type?: "number" } & InputNumberProps)
    | ({ type: DateTimeType } & InputDateTimeProps)
    | InputRootProps;
