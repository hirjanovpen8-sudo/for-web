import { Trans } from "@lingui/solid/macro";

import { useApi } from "@revolt/client";
import { useInstance } from "@revolt/instance";
import { A, useNavigate } from "@revolt/routing";
import { Button, Column, Text } from "@revolt/ui";

import { FlowTitle } from "./Flow";
import { Fields, Form } from "./Form";

/**
 * FemboyClub password recovery: username + recovery code + new password.
 * No email is involved.
 */
export default function FlowReset() {
  const api = useApi();
  const navigate = useNavigate();
  const { config } = useInstance();

  async function reset(data: FormData) {
    const username = data.get("username") as string;
    const code = data.get("recovery") as string;
    const newPassword = data.get("new-password") as string;
    const captcha = data.get("captcha") as string;

    await api.post("/auth/account/recovery", {
      username,
      code,
      new_password: newPassword,
      remove_sessions: true,
      captcha,
    });

    navigate("/login/auth", { replace: true });
  }

  return (
    <>
      <FlowTitle subtitle="Логин, код восстановления и новый пароль. Почта не нужна.">
        Восстановление пароля
      </FlowTitle>
      <Form onSubmit={reset} captcha={config.features.captcha.key}>
        <Fields
          fields={[
            "username",
            "recovery",
            { field: "new-password", value: "" },
          ]}
        />
        <Column gap="sm" align>
          <Text>
            Код выдавался при регистрации: 12 символов вида ABCD-EFGH-JKLM.
            Если код потерян — восстановить аккаунт сможет только админ
            сервера.
          </Text>
        </Column>
        <Button type="submit" size="md">
          <Trans>Reset</Trans>
        </Button>
      </Form>
      <A href="/login/auth">
        <Button variant="text">
          <Trans>Go back to login</Trans>
        </Button>
      </A>
    </>
  );
}