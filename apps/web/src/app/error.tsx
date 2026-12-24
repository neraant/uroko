"use client";

import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { Center } from "@workspace/design-system/components/layout/center";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button, buttonVariants } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import Link from "next/link";
import { toErrorMessage } from "@/shared/error/error.message";
import { routes } from "@/shared/routes.const";
import { texts } from "@/shared/texts.const";

type ErrorPageProps = {
  error: unknown;
  retry: () => void;
};

export default function ErrorPage({ error, retry }: ErrorPageProps) {
  const { reset: resetQueries } = useQueryErrorResetBoundary();

  function tryAgain() {
    resetQueries();
    retry();
  }

  return (
    <Center>
      <Card width="sm" padding="lg" gap="xl" align="center">
        <Card.Header align="center">
          <Card.Title variant="heading-sm" as="h1" align="center">
            {texts.error.title}
          </Card.Title>
          <Card.Description align="center">{toErrorMessage(error)}</Card.Description>
        </Card.Header>
        <Row gap="sm" justify="center">
          <Button onClick={tryAgain}>{texts.error.tryAgain}</Button>
          <Link href={routes.home} className={buttonVariants({ variant: "outline" })}>
            {texts.error.goHome}
          </Link>
        </Row>
      </Card>
    </Center>
  );
}
