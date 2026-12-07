import React from "react";

import { LegalDocView } from "../src/components/LegalDocView";
import { Screen } from "../src/components/ui";
import { privacySections } from "../src/lib/legalDocs";

export default function PrivacyScreen() {
  return (
    <Screen>
      <LegalDocView title="Политика обработки персональных данных" sections={privacySections()} />
    </Screen>
  );
}
