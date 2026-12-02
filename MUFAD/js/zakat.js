
document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    const fields = [
        "goldPrice",
        "silverPrice",
        "cashSavings",
        "bankSavings",
        "goldValue",
        "silverValue",
        "investments",
        "businessStock",
        "moneyOwed",
        "shortTermDebts",
        "otherLiabilities"
    ];

    const calculateButton = document.getElementById("calculateZakat");
    const resetButton = document.getElementById("resetZakat");
    const resultCard = document.getElementById("zakatResult");
    const message = document.getElementById("zakatMessage");

    const currencySelect = document.getElementById("currency");
    const nisabSelect = document.getElementById("nisabStandard");
    const lunarYearCheckbox = document.getElementById("lunarYearCompleted");

    function getNumber(id) {
        const element = document.getElementById(id);
        const value = Number(element.value);

        return Number.isFinite(value) && value >= 0 ? value : 0;
    }

    function formatCurrency(amount) {
        const currency = currencySelect.value;

        try {
            return new Intl.NumberFormat("en", {
                style: "currency",
                currency: currency,
                maximumFractionDigits: 2
            }).format(amount);
        } catch (error) {
            return currency + " " + amount.toFixed(2);
        }
    }

    function calculate() {
        message.textContent = "";

        const goldPrice = getNumber("goldPrice");
        const silverPrice = getNumber("silverPrice");

        const selectedStandard = nisabSelect.value;

        const requiredPrice = selectedStandard === "gold"
            ? goldPrice
            : silverPrice;

        if (requiredPrice <= 0) {
            message.textContent =
                "Please enter the current price per gram for your selected Nisab standard.";

            resultCard.hidden = true;
            return;
        }

        const nisabWeight = selectedStandard === "gold" ? 85 : 595;
        const nisabValue = requiredPrice * nisabWeight;

        const assets =
            getNumber("cashSavings") +
            getNumber("bankSavings") +
            getNumber("goldValue") +
            getNumber("silverValue") +
            getNumber("investments") +
            getNumber("businessStock") +
            getNumber("moneyOwed");

        const liabilities =
            getNumber("shortTermDebts") +
            getNumber("otherLiabilities");

        const netWealth = Math.max(0, assets - liabilities);

        const reachesNisab = netWealth >= nisabValue;
        const lunarYearCompleted = lunarYearCheckbox.checked;

        let zakatDue = 0;
        let resultTitle = "";
        let resultMessage = "";

        if (!reachesNisab) {
            resultTitle = "Below the Nisab Threshold";

            resultMessage =
                "Your net qualifying wealth is below the selected Nisab threshold. Based on the information entered, Zakat is not currently due under this calculation.";
        } else if (!lunarYearCompleted) {
            resultTitle = "Lunar Year Not Confirmed";

            resultMessage =
                "Your net qualifying wealth reaches Nisab, but you have not confirmed completion of one lunar year. The calculator has not included a Zakat payment. Please confirm your Zakat due date and applicable rules with a qualified scholar.";
        } else {
            zakatDue = netWealth * 0.025;

            resultTitle = "Zakat Is Due";

            resultMessage =
                "Your net qualifying wealth reaches the Nisab threshold, and you confirmed completion of one lunar year. Your estimated Zakat at 2.5% is shown above.";
        }

        document.getElementById("resultAssets").textContent =
            formatCurrency(assets);

        document.getElementById("resultLiabilities").textContent =
            formatCurrency(liabilities);

        document.getElementById("resultNetWealth").textContent =
            formatCurrency(netWealth);

        document.getElementById("resultNisab").textContent =
            formatCurrency(nisabValue);

        document.getElementById("resultZakat").textContent =
            formatCurrency(zakatDue);

        document.getElementById("zakatResultTitle").textContent =
            resultTitle;

        document.getElementById("zakatResultMessage").textContent =
            resultMessage;

        resultCard.hidden = false;

        resultCard.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    function resetCalculator() {
        fields.forEach(function (id) {
            document.getElementById(id).value = "";
        });

        nisabSelect.value = "silver";
        currencySelect.value = "NGN";
        lunarYearCheckbox.checked = false;

        message.textContent = "";
        resultCard.hidden = true;
    }

    calculateButton.addEventListener("click", calculate);
    resetButton.addEventListener("click", resetCalculator);

});
