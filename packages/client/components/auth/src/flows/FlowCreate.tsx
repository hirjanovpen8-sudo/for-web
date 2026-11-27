import { Trans } from "@lingui/solid/macro";
import { Show, createSignal } from "solid-js";
import { styled } from "styled-system/jsx";

import { useApi, useClientLifecycle } from "@revolt/client";
import { useInstance } from "@revolt/instance";
import { useModals } from "@revolt/modal";
import { A, useNavigate, useParams } from "@revolt/routing";
import { Button, Column, Text } from "@revolt/ui";
import { Symbol } from "@revolt/ui/components/utils/Symbol";

import { FlowTitle } from "./Flow";
import { Fields, Form } from "./Form";

const BackAction = styled("div", {
  base: {
    width: "100%",
    "& a, & button": { width: "100%" },
    "& button": { gap: "4px" },
  },
});

const CodeBox = styled("div", {
  base: {
    width: "100%",
    padding: "18px 20px",
    borderRadius: "14px",
    textAlign: "center",
    fontFamily: "var(--fonts-monospace)",
    fontSize: "1.55rem",
    fontWeight: 700,
    letterSpacing: "0.16em",
    color: "var(--md-sys-color-on-surface)",
    background:
      "linear-gradient(135deg, color-mix(in srgb, var(--md-sys-color-primary) 18%, transparent), color-mix(in srgb, #9b6bff 22%, transparent))",
    border: "1px solid color-mix(in srgb, var(--md-sys-color-primary) 45%, transparent)",
    userSelect: "all",
  },
});

/**
 * FemboyClub: accounts are username + password, the internal email is derived.
 */
export function usernameToEmail(username: string) {
  return `${username.trim().toLowerCase()}@femboyclub.local`;
}

/**
 * Flow for creating a new account
 */
export default function FlowCreate() {
  const api = useApi();
  const navigate = useNavigate();
  const { code } = useParams();
  const modals = useModals();
  const { login } = useClientLifecycle();
  const { config } = useInstance();

  const [recoveryCode, setRecoveryCode] = createSignal<string | null>(null);
  const [pending, setPending] = createSignal<{ email: string; password: string } | null>(null);

  async function finishLogin() {
    const p = pending();
    if (!p) return;
    await login({ email: p.email, password: p.password }, modals);
    navigate("/login/auth", { replace: true });
  }

  /**
   * Create an account
   * @param data Form Data
   */
  async function create(data: FormData) {
    const username = (data.get("username") as string) || "";
    const password = data.get("new-password") as string;
    const captcha = data.get("captcha") as string;
    const invite = data.get("invite") as string;
    const email = usernameToEmail(username);

    const result = (await api.post("/auth/account/create", {
      email,
      password,
      captcha,
      ...(invite ? { invite } : {}),
    })) as { recovery_code?: string } | undefined;

    const recovery = result?.recovery_code ?? null;
    setPending({ email, password });

    if (!recovery) {
      // Older backend without recovery codes: just log in.
      await finishLogin();
      return;
    }

    setRecoveryCode(recovery);
  }

  return (
    <>
      <Show
        when={recoveryCode()}
        fallback={
          <>
            <FlowTitle subtitle="Логин, пароль и инвайт-код — всё, что нужно.">
              Присоединиться к FemboyClub
            </FlowTitle>
            <Form onSubmit={create} captcha={config.features.captcha.key}>
              <Fields fields={["username", "new-password"]} />
              <Show when={config.features.invite_only}>
                <Fields fields={[{ field: "invite", value: code }]} />
              </Show>
              <Button type="submit" size="md">
                <Trans>Create account</Trans>
              </Button>
              <BackAction>
                <A href="..">
                  <Button variant="text">
                    <Symbol size={18}>arrow_back</Symbol> <Trans>Back</Trans>
                  </Button>
                </A>
              </BackAction>
            </Form>
          </>
        }
      >
        <FlowTitle subtitle="Он показывается один раз. Сохрани его в надёжном месте.">
          Код восстановления
        </FlowTitle>
        <CodeBox>{recoveryCode()}</CodeBox>
        <Column gap="sm" align>
          <Text>
            Если забудешь пароль, войди по логину и этому коду — пароль можно
            будет сменить без почты. Код уникален для твоего логина.
          </Text>
          <Button type="button" size="md" onPress={finishLogin}>
            Я сохранил код — войти
          </Button>
        </Column>
      </Show>
    </>
  );
}