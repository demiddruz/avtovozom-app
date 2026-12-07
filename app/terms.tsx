import React from "react";

import { LegalDocView } from "../src/components/LegalDocView";
import { Screen } from "../src/components/ui";
import { termsSections } from "../src/lib/legalDocs";

export default function TermsScreen() {
  return (
    <Screen>
      <LegalDocView title="Пользовательское соглашение" sections={termsSections()} />
    </Screen>
  );
}
