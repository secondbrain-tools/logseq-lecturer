# Delta: interactive-app-components

## ADDED Requirements

### Requirement: Supply the built-in demonstration App

The reviewed public catalog SHALL supply the App `lecturer-demo` with a Component declaration for `experiment-controls`, `experiment-histogram` and `experiment-summary`. No Template default and no App Preset of the public catalog SHALL select the App; a Publication or a Design profile selects it through its Apps list. The App SHALL keep one experiment per deck: the number of dice, the recorded sums and whether automatic rolling is on. Every occurrence of its Components SHALL show that experiment. Each `experiment-histogram` occurrence SHALL keep its own display option, counts or shares. Changing the number of dice SHALL clear the recorded sums. Automatic rolling SHALL add samples only while at least one occurrence of the App is visible. The App SHALL run from its captured files alone: it SHALL request no network resource and SHALL import no module outside its own artifact.

#### Scenario: Roll on one Slide and read the result on two others

- **GIVEN** a Presentation with `experiment-controls` on one Slide, `experiment-histogram` on the next and `experiment-summary` on the third
- **WHEN** the viewer selects two dice and activates **Roll** three times on the first Slide, then opens the second and the third Slide
- **THEN** the histogram shows three samples distributed over the sums 2 to 12
- **AND** the summary reports three samples and an expected mean of 7

#### Scenario: Keep the display option of each histogram

- **GIVEN** one Slide contains two `experiment-histogram` occurrences and the experiment holds ten samples
- **WHEN** the viewer switches the first histogram to shares and then activates **Roll** in a controls occurrence
- **THEN** the first histogram shows shares and the second shows counts, and both show eleven samples

#### Scenario: Clear the samples when the number of dice changes

- **GIVEN** the experiment holds samples of two dice
- **WHEN** the viewer selects three dice
- **THEN** every visible occurrence shows no sample, and the summary reports an expected mean of 10.5

#### Scenario: Pause automatic rolling while no occurrence is visible

- **GIVEN** automatic rolling is on and the summary reports 40 samples when the viewer leaves the Slide
- **WHEN** the viewer stays for two seconds on a Slide without an occurrence of the App and returns
- **THEN** the summary reports 40 samples on return and continues to count from there

#### Scenario: Leave Presentations without the App unchanged

- **GIVEN** a Publication whose effective Apps list does not contain `lecturer-demo`
- **WHEN** its Presentation is generated with the built-in catalog
- **THEN** the build contains no file below `apps/lecturer-demo/`
