import { AlertTriangleIcon } from "lucide-react";
import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectTrigger, SelectValue } from "@/components/ui/select";

export const DeleteAccount = (): JSX.Element => {
  // Data for the consequences of account deletion
  const deletionConsequences = [
    "Remove all your personal data and saved information.",
    "Cancel any active subscriptions or ongoing orders.",
    "Erase your payment methods and transaction history.",
    "Disable access to the FuelFriend app and services.",
  ];

  return (
    <div className="relative w-full min-h-screen bg-white">

      {/* Main Content */}
      <div className="flex flex-col w-full max-w-sm items-center gap-5 absolute top-[34px] left-1/2 transform -translate-x-1/2 px-4">
        <div className="flex flex-col w-full items-center gap-5 relative flex-[0_0_auto]">
          {/* Warning Icon */}
          <div className="relative w-[84px] h-[84px] bg-errorlighter rounded-[42px] flex items-center justify-center">
            <AlertTriangleIcon className="w-[45px] h-[45px] text-errormain" />
          </div>

          <div className="flex flex-col items-start gap-[13px] relative self-stretch w-full flex-[0_0_auto]">
            <div className="flex flex-col items-start gap-4 relative self-stretch w-full flex-[0_0_auto]">
              {/* Heading and Subheading */}
              <div className="flex flex-col items-center justify-center gap-3 relative self-stretch w-full flex-[0_0_auto]">
                <h2 className="relative self-stretch mt-[-1.00px] font-heading-h2 font-[number:var(--heading-h2-font-weight)] text-secondary-colorsmain text-[length:var(--heading-h2-font-size)] text-center tracking-[var(--heading-h2-letter-spacing)] leading-[var(--heading-h2-line-height)] [font-style:var(--heading-h2-font-style)]">
                  Are you sure you want to delete your account?
                </h2>

                <p className="relative self-stretch font-body-text font-[number:var(--body-text-font-weight)] text-secondary-colorsmain text-[length:var(--body-text-font-size)] text-center tracking-[var(--body-text-letter-spacing)] leading-[var(--body-text-line-height)] [font-style:var(--body-text-font-style)]">
                  This Action is permanent and cannot be undone.
                </p>
              </div>

              {/* Information Card */}
              <Card className="border border-solid border-[#ededed] rounded-2xl">
                <CardContent className="p-4">
                  <div className="flex flex-col w-full items-start gap-2">
                    <div className="flex items-center justify-around gap-4 relative self-stretch w-full flex-[0_0_auto]">
                      <h3 className="relative w-[298px] mt-[-1.00px] font-card-heading-text font-[number:var(--card-heading-text-font-weight)] text-secondary-colorsmain text-[length:var(--card-heading-text-font-size)] tracking-[var(--card-heading-text-letter-spacing)] leading-[var(--card-heading-text-line-height)] [font-style:var(--card-heading-text-font-style)]">
                        Deleting your FuelFriendly account will:
                      </h3>
                    </div>

                    <div className="relative self-stretch font-subtitle-1 font-[number:var(--subtitle-1-font-weight)] text-secondary-colorslight text-[length:var(--subtitle-1-font-size)] tracking-[var(--subtitle-1-letter-spacing)] leading-[var(--subtitle-1-line-height)] [font-style:var(--subtitle-1-font-style)]">
                      {deletionConsequences.map((consequence, index) => (
                        <React.Fragment key={index}>
                          {index > 0 && <br />}
                          {consequence}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Reason for Leaving */}
            <div className="flex flex-col items-center gap-[13px] relative self-stretch w-full flex-[0_0_auto]">
              <p className="relative self-stretch mt-[-1.00px] font-body-text font-[number:var(--body-text-font-weight)] text-secondary-colorsmain text-[length:var(--body-text-font-size)] text-center tracking-[var(--body-text-letter-spacing)] leading-[var(--body-text-line-height)] [font-style:var(--body-text-font-style)]">
                Tell us why you are leaving (Optional)
              </p>

              <Select>
                <SelectTrigger className="px-4 py-3 relative self-stretch w-full flex-[0_0_auto] rounded-[30px] border border-solid border-[#606268]">
                  <SelectValue
                    placeholder="Select..."
                    className="text-[#00000080]"
                  />
                </SelectTrigger>
              </Select>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col w-full items-center gap-4 relative flex-[0_0_auto]">
          <Button
            className="flex items-center justify-center gap-2.5 px-4 py-3 relative self-stretch w-full flex-[0_0_auto] bg-errormain rounded-[30px] font-button-text text-white"
            variant="destructive"
          >
            Delete Account
          </Button>

          <Button
            className="flex items-center justify-center gap-2.5 px-4 py-3 relative self-stretch w-full flex-[0_0_auto] bg-backgroundpaper rounded-[30px] border-[0.5px] border-solid border-[#606268] font-button-text text-secondary-colorslight"
            variant="outline"
          >
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
};
