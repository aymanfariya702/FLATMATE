import { useMemo, useState } from 'react';
import { Calculator, Info, RotateCcw, Users, Wifi, Zap, Droplets } from 'lucide-react';
import Button from '../components/Button';
import Input from '../components/Input';

const DEFAULT_VALUES = {
  monthlyRent: '20000',
  flatmates: '2',
  electricity: '1200',
  water: '300',
  internet: '500',
  otherExpenses: '0',
};

const formatINR = (amount) =>
  `₹${Math.round(amount).toLocaleString('en-IN')}`;

function RentCalculatorPage() {
  const [values, setValues] = useState(DEFAULT_VALUES);

  const parsed = useMemo(() => {
    const errors = {};

    const rent = Number(values.monthlyRent || 0);
    const flatmates = Number(values.flatmates);
    const electricity = Number(values.electricity || 0);
    const water = Number(values.water || 0);
    const internet = Number(values.internet || 0);
    const other = Number(values.otherExpenses || 0);

    if (Number.isNaN(rent) || rent < 0) {
      errors.monthlyRent = 'Monthly rent cannot be negative.';
    }
    if (!Number.isInteger(flatmates) || flatmates < 1 || flatmates > 20) {
      errors.flatmates = 'Enter a whole number of flatmates between 1 and 20.';
    }
    if (Number.isNaN(electricity) || electricity < 0) {
      errors.electricity = 'Electricity expense cannot be negative.';
    }
    if (Number.isNaN(water) || water < 0) {
      errors.water = 'Water expense cannot be negative.';
    }
    if (Number.isNaN(internet) || internet < 0) {
      errors.internet = 'Internet expense cannot be negative.';
    }
    if (Number.isNaN(other) || other < 0) {
      errors.otherExpenses = 'Other shared expenses cannot be negative.';
    }

    const hasErrors = Object.keys(errors).length > 0;
    if (hasErrors) {
      return {
        errors,
        isValid: false,
        totalRent: 0,
        totalExpenses: 0,
        rentShare: 0,
        expenseShare: 0,
        totalPerPerson: 0,
      };
    }

    const totalExpenses = electricity + water + internet + other;
    const rentShare = rent / flatmates;
    const expenseShare = totalExpenses / flatmates;
    const totalPerPerson = rentShare + expenseShare;

    return {
      errors,
      isValid: true,
      totalRent: rent,
      totalExpenses,
      rentShare,
      expenseShare,
      totalPerPerson,
      flatmates,
    };
  }, [values]);

  const handleFieldChange = (field) => (event) => {
    setValues((prev) => ({
      ...prev,
      [field]: event.target.value,
    }));
  };

  const handleReset = () => {
    setValues(DEFAULT_VALUES);
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#3F8178]">
            FlatMate Utility
          </p>
          <h1 className="mt-1 text-3xl font-bold text-[#172B4D]">
            Rent Splitting Calculator
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#172B4D]/75">
            Estimate each flatmate&apos;s monthly share across rent and shared
            household utilities in seconds.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={handleReset}>
          <span className="inline-flex items-center gap-1.5">
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset Calculator</span>
          </span>
        </Button>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Inputs */}
        <div className="rounded-lg border border-[#172B4D]/12 bg-white p-6 sm:p-8 lg:col-span-7">
          <h2 className="text-base font-semibold text-[#172B4D]">
            Monthly Rent &amp; Shared Expenses
          </h2>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Input
              label="Total Monthly Rent (₹)"
              type="number"
              min={0}
              step={500}
              value={values.monthlyRent}
              error={parsed.errors.monthlyRent}
              onChange={handleFieldChange('monthlyRent')}
            />

            <Input
              label="Number of Flatmates"
              type="number"
              min={1}
              max={20}
              step={1}
              icon={Users}
              value={values.flatmates}
              error={parsed.errors.flatmates}
              onChange={handleFieldChange('flatmates')}
            />

            <Input
              label="Monthly Electricity (₹)"
              type="number"
              min={0}
              step={100}
              icon={Zap}
              value={values.electricity}
              error={parsed.errors.electricity}
              onChange={handleFieldChange('electricity')}
            />

            <Input
              label="Monthly Water (₹)"
              type="number"
              min={0}
              step={50}
              icon={Droplets}
              value={values.water}
              error={parsed.errors.water}
              onChange={handleFieldChange('water')}
            />

            <Input
              label="Internet / WiFi (₹)"
              type="number"
              min={0}
              step={100}
              icon={Wifi}
              value={values.internet}
              error={parsed.errors.internet}
              onChange={handleFieldChange('internet')}
            />

            <Input
              label="Other Shared Expenses (₹)"
              type="number"
              min={0}
              step={100}
              helperText="Maid, gas, maintenance, groceries"
              value={values.otherExpenses}
              error={parsed.errors.otherExpenses}
              onChange={handleFieldChange('otherExpenses')}
            />
          </div>
        </div>

        {/* Live Calculation Summary */}
        <aside className="space-y-4 lg:col-span-5">
          <div className="rounded-lg border border-[#172B4D]/15 bg-[#172B4D] p-6 text-[#F7F6F2] sm:p-8">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F7F6F2]/75">
              <Calculator className="h-4 w-4 text-[#3F8178]" aria-hidden="true" />
              <span>Monthly Per-Person Contribution</span>
            </div>

            <p className="mt-3 text-4xl font-bold tracking-tight">
              {parsed.isValid ? formatINR(parsed.totalPerPerson) : '—'}
            </p>
            <p className="mt-1 text-xs text-[#F7F6F2]/70">
              {parsed.isValid
                ? `Split equally among ${parsed.flatmates} flatmate${
                    parsed.flatmates > 1 ? 's' : ''
                  }`
                : 'Fix input errors to calculate'}
            </p>

            <div className="mt-6 space-y-3 border-t border-[#F7F6F2]/15 pt-5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#F7F6F2]/75">Equal Rent Share</span>
                <strong>
                  {parsed.isValid ? formatINR(parsed.rentShare) : '—'}
                </strong>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#F7F6F2]/75">Equal Expense Share</span>
                <strong>
                  {parsed.isValid ? formatINR(parsed.expenseShare) : '—'}
                </strong>
              </div>

              <div className="flex items-center justify-between border-t border-[#F7F6F2]/15 pt-3 text-xs text-[#F7F6F2]/70">
                <span>Total Monthly Household Outflow</span>
                <span>
                  {parsed.isValid
                    ? formatINR(parsed.totalRent + parsed.totalExpenses)
                    : '—'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-lg border border-[#172B4D]/12 bg-white p-4 text-xs leading-relaxed text-[#172B4D]/75">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#3F8178]" aria-hidden="true" />
            <span>
              This is an estimation and calculation tool only. FlatMate does not
              process rent payments or money transfers.
            </span>
          </div>
        </aside>
      </div>
    </section>
  );
}

export default RentCalculatorPage;
