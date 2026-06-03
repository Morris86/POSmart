# POSmart

## Getting started

To make it easy for you to get started with GitLab, here's a list of recommended next steps.

Already a pro? Just edit this README.md and make it your own. Want to make it easy? [Use the template at the bottom](#editing-this-readme)!

## Add your files

- [ ] [Create](https://docs.gitlab.com/ee/user/project/repository/web_editor.html#create-a-file) or [upload](https://docs.gitlab.com/ee/user/project/repository/web_editor.html#upload-a-file) files
- [ ] [Add files using the command line](https://docs.gitlab.com/topics/git/add_files/#add-files-to-a-git-repository) or push an existing Git repository with the following command:

```
cd existing_repo
git remote add origin https://capstone.cs.utah.edu/posmart/posmart.git
git branch -M main
git push -uf origin main
```

## Integrate with your tools

- [ ] [Set up project integrations](https://capstone.cs.utah.edu/posmart/posmart/-/settings/integrations)

## Collaborate with your team

- [ ] [Invite team members and collaborators](https://docs.gitlab.com/ee/user/project/members/)
- [ ] [Create a new merge request](https://docs.gitlab.com/ee/user/project/merge_requests/creating_merge_requests.html)
- [ ] [Automatically close issues from merge requests](https://docs.gitlab.com/ee/user/project/issues/managing_issues.html#closing-issues-automatically)
- [ ] [Enable merge request approvals](https://docs.gitlab.com/ee/user/project/merge_requests/approvals/)
- [ ] [Set auto-merge](https://docs.gitlab.com/user/project/merge_requests/auto_merge/)

## Test and Deploy

Use the built-in continuous integration in GitLab.

- [ ] [Get started with GitLab CI/CD](https://docs.gitlab.com/ee/ci/quick_start/)
- [ ] [Analyze your code for known vulnerabilities with Static Application Security Testing (SAST)](https://docs.gitlab.com/ee/user/application_security/sast/)
- [ ] [Deploy to Kubernetes, Amazon EC2, or Amazon ECS using Auto Deploy](https://docs.gitlab.com/ee/topics/autodevops/requirements.html)
- [ ] [Use pull-based deployments for improved Kubernetes management](https://docs.gitlab.com/ee/user/clusters/agent/)
- [ ] [Set up protected environments](https://docs.gitlab.com/ee/ci/environments/protected_environments.html)

***

# Editing this README

When you're ready to make this README your own, just edit this file and use the handy template below (or feel free to structure it however you want - this is just a starting point!). Thanks to [makeareadme.com](https://www.makeareadme.com/) for this template.

## Suggestions for a good README

Every project is different, so consider which of these sections apply to yours. The sections used in the template are suggestions for most open source projects. Also keep in mind that while a README can be too long and detailed, too long is better than too short. If you think your README is too long, consider utilizing another form of documentation rather than cutting out information.

## POSmart

## Description

POSmart is a mobile-based Point of Sale (POS) system designed specifically for
small to mid-sized restaurants. Our goal is to provide an affordable, customizable, and
all-in-one solution that empowers restaurant owners to manage their POS systems
directly from their mobile devices.

With POSmart, restaurant owners will have complete freedom to tailor their POS
experience to their unique needs without relying on expensive or restrictive third-party
software. From creating detailed menu items with ingredient lists, photos, and nutrition
facts to designing interactive floor plans and managing reservations, POSmart puts
control back into the hands of owners.

The centerpiece of POSmart is its customizable POS interface, which allows owners to
easily build, test, and preview the same system their employees will use. Beyond standard
POS functionality, POSmart aims to integrate insights that help owners make
smarter business decisions, highlighting popular items, sending restock alerts, and
providing data-backed recommendations to improve sales and efficiency.

By combining multiple tools, menu management, floor planning, reservation systems,
and analytics into a single, affordable platform, POSmart will revolutionize how smaller
restaurants operate. We’re creating not just another POS system, but a personalized
digital hub that enables owners to get their businesses running quickly, streamline
employee workflows, and enhance the customer experience.

POSmart is more than software; it’s an opportunity for small restaurant owners to
compete with larger establishments through technology that’s intuitive, powerful, and
accessible.

## Visuals
Show prototype demo when done

## Installation
### Frontend
To be able to run the frontend you must have node installed. Once installed, simply run 
``` bash 
cd frontend
cd POSmart 
npm install 
npm start 
 ``` 
in the console. If you have any questions about how the expo app simulation works please visit [Here!](https://docs.expo.dev/get-started/set-up-your-environment/?platform=ios&device=physical&mode=development-build)
### Backend
Running the backend is much simpler, visit the [Docker](https://docs.expo.dev/get-started/set-up-your-environment/?platform=ios&device=physical&mode=development-build) website and download docker. This will download docker desktop and the docker cli. Once installed, simply run 
``` bash 
cd backend
docker compose up -d --build 
``` 
To program within this container, download the VSCode Extensions for docker, open the vscode command search bar, and enter the container. Once inside you can code as if you have node installed! 

To utilize the shell inside the container, run 
``` bash 
docker compose exec backend sh
```

## Usage
Use examples liberally, and show the expected output if you can. It's helpful to have inline the smallest example of usage that you can demonstrate, while providing links to more sophisticated examples if they are too long to reasonably include in the README.

## Support
Tell people where they can go to for help. It can be any combination of an issue tracker, a chat room, an email address, etc.

## Roadmap
If you have ideas for releases in the future, it is a good idea to list them in the README.

## Contributing
State if you are open to contributions and what your requirements are for accepting them.

For people who want to make changes to your project, it's helpful to have some documentation on how to get started. Perhaps there is a script that they should run or some environment variables that they need to set. Make these steps explicit. These instructions could also be useful to your future self.

You can also document commands to lint the code or run tests. These steps help to ensure high code quality and reduce the likelihood that the changes inadvertently break something. Having instructions for running tests is especially helpful if it requires external setup, such as starting a Selenium server for testing in a browser.

## Authors and acknowledgment
Show your appreciation to those who have contributed to the project.

## License
For open source projects, say how it is licensed.

## Project status
If you have run out of energy or time for your project, put a note at the top of the README saying that development has slowed down or stopped completely. Someone may choose to fork your project or volunteer to step in as a maintainer or owner, allowing your project to keep going. You can also make an explicit request for maintainers.
